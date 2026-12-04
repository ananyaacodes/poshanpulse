from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles, scope_children_query
from app.assessments.local_nutrition_recommender import generate_local_nutrition_recommendations
from app.assessments.nutrition_engine import evaluate_nutrition_intelligence
from app.database.session import get_db
from app.models.models import AnemiaScreening, Child, GrowthAssessment, GrowthMeasurement, NutritionAssessment, User
from app.schemas.schemas import NutritionAssessmentCreate
from app.services.alert_service import create_alert_if_needed, log_activity

router = APIRouter(prefix="/api/nutrition", tags=["Nutrition Intelligence"])


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def run_nutrition_assessment(
    payload: NutritionAssessmentCreate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, payload.child_id, current_user)
    assess_date = payload.assessment_date or date.today()
    age_months = round(max(0, (assess_date - child.date_of_birth).days) / 30.4375, 1)

    latest_growth = (
        db.query(GrowthAssessment)
        .filter(GrowthAssessment.child_id == child.id)
        .order_by(GrowthAssessment.assessment_date.desc(), GrowthAssessment.id.desc())
        .first()
    )
    latest_anemia = (
        db.query(AnemiaScreening)
        .filter(AnemiaScreening.child_id == child.id)
        .order_by(AnemiaScreening.screening_date.desc(), AnemiaScreening.id.desc())
        .first()
    )

    growth_dict = (
        {
            "waz": latest_growth.waz,
            "haz": latest_growth.haz,
            "whz": latest_growth.whz,
            "baz": latest_growth.baz,
            "reference_standard": latest_growth.reference_standard,
        }
        if latest_growth
        else None
    )
    anemia_dict = (
        {
            "screening_status": latest_anemia.screening_status,
            "altitude_adjusted_hb_g_dl": latest_anemia.altitude_adjusted_hb_g_dl,
            "threshold_used": latest_anemia.threshold_used,
        }
        if latest_anemia
        else None
    )

    result = evaluate_nutrition_intelligence(
        age_months=age_months,
        dietary_preference=child.dietary_preference,
        food_allergies=child.food_allergies,
        meals_per_day=payload.meals_per_day,
        consumes_pulses=payload.consumes_pulses,
        consumes_greens=payload.consumes_greens,
        consumes_milk_curd=payload.consumes_milk_curd,
        consumes_fruits=payload.consumes_fruits,
        consumes_eggs=payload.consumes_eggs,
        consumes_millets=payload.consumes_millets,
        latest_growth=growth_dict,
        latest_anemia=anemia_dict,
        dietary_notes=payload.dietary_notes,
    )

    na = NutritionAssessment(
        child_id=child.id,
        growth_assessment_id=latest_growth.id if latest_growth else None,
        assessment_date=assess_date,
        dietary_diversity_score=result.dietary_diversity_score,
        meals_per_day=payload.meals_per_day,
        consumes_pulses=payload.consumes_pulses,
        consumes_greens=payload.consumes_greens,
        consumes_milk_curd=payload.consumes_milk_curd,
        consumes_fruits=payload.consumes_fruits,
        consumes_eggs=payload.consumes_eggs,
        consumes_millets=payload.consumes_millets,
        dietary_notes=payload.dietary_notes.strip(),
        risk_level=result.risk_level,
        triggered_rules=result.triggered_rules,
        explanation_items=result.explanation_items,
        recommendations=result.recommendations,
        education_points=result.education_points,
        reference_sources=result.reference_sources,
        assessed_by_user_id=current_user.id,
    )
    db.add(na)
    db.flush()

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="NUTRITION_ASSESSMENT_COMPLETED",
        entity_type="nutrition_assessment",
        entity_id=na.id,
        details={"risk_level": result.risk_level, "diversity_score": result.dietary_diversity_score},
    )

    if result.risk_level in ("high", "moderate"):
        reasons = "; ".join(r["reason"] for r in result.triggered_rules[:2]) or "Nutrition risk rules triggered."
        next_step = result.recommendations[0] if result.recommendations else "Provide nutrition counselling and schedule follow-up."
        create_alert_if_needed(
            db,
            child=child,
            category="potential_nutrition_concern",
            priority="high" if result.risk_level == "high" else "medium",
            title=f"Nutrition Risk Flag ({result.risk_level.title()})",
            reason=reasons,
            rule_reference="ICMR-NIN / WHO IYCF Explainable Rules Engine",
            recommended_action=next_step,
            source_type="nutrition_assessment",
            source_id=na.id,
            assigned_to_user_id=current_user.id,
        )

    db.commit()
    return {
        "id": na.id,
        "child_id": na.child_id,
        "child_uid": child.child_uid,
        "child_name": child.full_name,
        "assessment_date": na.assessment_date.isoformat(),
        "dietary_diversity_score": na.dietary_diversity_score,
        "meals_per_day": na.meals_per_day,
        "risk_level": na.risk_level,
        "triggered_rules": na.triggered_rules,
        "explanation_items": na.explanation_items,
        "recommendations": na.recommendations,
        "education_points": na.education_points,
        "reference_sources": na.reference_sources,
        "assessed_by_name": current_user.full_name,
        "engine_disclosure": "Deterministic, transparent rule-based decision support (no synthetic ML or external black-box API).",
    }


@router.get("/children/{child_id}")
def get_child_nutrition_history(
    child_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    assessments = (
        db.query(NutritionAssessment)
        .filter(NutritionAssessment.child_id == child.id)
        .order_by(NutritionAssessment.assessment_date.desc(), NutritionAssessment.id.desc())
        .all()
    )
    return {
        "child_id": child.id,
        "child_uid": child.child_uid,
        "full_name": child.full_name,
        "dietary_preference": child.dietary_preference,
        "food_allergies": child.food_allergies,
        "assessments": [
            {
                "id": n.id,
                "assessment_date": n.assessment_date.isoformat(),
                "dietary_diversity_score": n.dietary_diversity_score,
                "meals_per_day": n.meals_per_day,
                "consumes_pulses": n.consumes_pulses,
                "consumes_greens": n.consumes_greens,
                "consumes_milk_curd": n.consumes_milk_curd,
                "consumes_fruits": n.consumes_fruits,
                "consumes_eggs": n.consumes_eggs,
                "consumes_millets": n.consumes_millets,
                "dietary_notes": n.dietary_notes,
                "risk_level": n.risk_level,
                "triggered_rules": n.triggered_rules,
                "explanation_items": n.explanation_items,
                "recommendations": n.recommendations,
                "education_points": n.education_points,
                "reference_sources": n.reference_sources,
            }
            for n in assessments
        ],
    }


@router.get("/overview")
def get_nutrition_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    children = scope_children_query(db.query(Child).options(joinedload(Child.centre)), current_user).all()
    items = []
    for c in children:
        latest = (
            db.query(NutritionAssessment)
            .filter(NutritionAssessment.child_id == c.id)
            .order_by(NutritionAssessment.assessment_date.desc(), NutritionAssessment.id.desc())
            .first()
        )
        if latest:
            items.append({
                "id": latest.id,
                "child_id": c.id,
                "child_uid": c.child_uid,
                "child_name": c.full_name,
                "centre_name": c.centre.name if c.centre else "",
                "assessment_date": latest.assessment_date.isoformat(),
                "dietary_diversity_score": latest.dietary_diversity_score,
                "meals_per_day": latest.meals_per_day,
                "risk_level": latest.risk_level,
                "triggered_rules": latest.triggered_rules,
                "explanation_items": latest.explanation_items,
                "recommendations": latest.recommendations,
                "education_points": latest.education_points,
            })
    return {"items": items}


@router.get("/children/{child_id}/recommendations")
def get_local_nutrition_recommendations(
    child_id: int,
    lang: str = Query(default="en", pattern="^(en|hi|or)$"),
    seed_offset: int = Query(default=0, ge=0, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate personalised, Odisha-local, allergy-safe food recommendations and daily/weekly meal plans."""
    child = ensure_child_access(db, child_id, current_user)
    age_months = round(max(0, (date.today() - child.date_of_birth).days) / 30.4375, 1)

    latest_meas = (
        db.query(GrowthMeasurement)
        .filter(GrowthMeasurement.child_id == child.id)
        .order_by(GrowthMeasurement.measurement_date.desc(), GrowthMeasurement.id.desc())
        .first()
    )
    latest_growth = (
        db.query(GrowthAssessment)
        .filter(GrowthAssessment.measurement_id == latest_meas.id)
        .first()
        if latest_meas
        else None
    )
    latest_nut = (
        db.query(NutritionAssessment)
        .filter(NutritionAssessment.child_id == child.id)
        .order_by(NutritionAssessment.assessment_date.desc(), NutritionAssessment.id.desc())
        .first()
    )
    latest_anemia = (
        db.query(AnemiaScreening)
        .filter(AnemiaScreening.child_id == child.id)
        .order_by(AnemiaScreening.screening_date.desc(), AnemiaScreening.id.desc())
        .first()
    )

    return generate_local_nutrition_recommendations(
        child_id=child.id,
        child_uid=child.child_uid,
        full_name=child.full_name,
        age_months=age_months,
        gender=child.gender,
        height_cm=latest_meas.height_cm if latest_meas else None,
        weight_kg=latest_meas.weight_kg if latest_meas else None,
        waz=latest_growth.waz if latest_growth else None,
        haz=latest_growth.haz if latest_growth else None,
        whz=latest_growth.whz if latest_growth else None,
        baz=latest_growth.baz if latest_growth else None,
        nutrition_risk=latest_nut.risk_level if latest_nut else "pending",
        anemia_status=latest_anemia.screening_status if latest_anemia else "not_screened",
        hb_g_dl=latest_anemia.altitude_adjusted_hb_g_dl if latest_anemia else None,
        dietary_preference=child.dietary_preference,
        food_allergies=child.food_allergies,
        lang=lang,
        seed_offset=seed_offset,
    )
