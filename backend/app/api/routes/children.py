from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles, scope_children_query
from app.assessments.growth_engine import evaluate_growth_measurement
from app.database.session import get_db
from app.models.models import (
    ActivityLog,
    Alert,
    AnemiaScreening,
    Centre,
    Child,
    FollowUp,
    GrowthAssessment,
    GrowthMeasurement,
    Guardian,
    Institution,
    NutritionAssessment,
    User,
)
from app.schemas.schemas import ChildCreateRequest, ChildUpdateRequest
from app.services.alert_service import create_alert_if_needed, log_activity

router = APIRouter(prefix="/api", tags=["Children & Institutions"])


def _calc_age_months(dob: date, ref_date: date | None = None) -> float:
    ref = ref_date or date.today()
    return round(max(0, (ref - dob).days) / 30.4375, 1)


def _age_group_label(age_months: float) -> str:
    if age_months < 24:
        return "0-2y"
    if age_months < 60:
        return "2-5y"
    if age_months < 144:
        return "5-12y"
    return "12-18y"


def _next_child_uid(db: Session) -> str:
    year = date.today().year
    last_child = db.query(Child).order_by(Child.id.desc()).first()
    next_seq = (last_child.id + 1) if last_child else 1
    candidate = f"PP-{year}-{next_seq:04d}"
    while db.query(Child).filter(Child.child_uid == candidate).first():
        next_seq += 1
        candidate = f"PP-{year}-{next_seq:04d}"
    return candidate


def _serialize_child_summary(db: Session, child: Child) -> dict[str, Any]:
    age_months = _calc_age_months(child.date_of_birth)
    latest_growth = (
        db.query(GrowthAssessment)
        .filter(GrowthAssessment.child_id == child.id)
        .order_by(GrowthAssessment.assessment_date.desc(), GrowthAssessment.id.desc())
        .first()
    )
    latest_meas = (
        db.query(GrowthMeasurement)
        .filter(GrowthMeasurement.child_id == child.id)
        .order_by(GrowthMeasurement.measurement_date.desc(), GrowthMeasurement.id.desc())
        .first()
    )
    latest_nutrition = (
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
    latest_followup = (
        db.query(FollowUp)
        .filter(FollowUp.child_id == child.id)
        .order_by(FollowUp.updated_at.desc(), FollowUp.id.desc())
        .first()
    )
    open_alerts = (
        db.query(Alert)
        .filter(Alert.child_id == child.id, Alert.status.in_(["open", "acknowledged", "in_progress"]))
        .count()
    )

    return {
        "id": child.id,
        "child_uid": child.child_uid,
        "full_name": child.full_name,
        "date_of_birth": child.date_of_birth.isoformat(),
        "age_months": age_months,
        "age_group": _age_group_label(age_months),
        "gender": child.gender,
        "guardian_name": child.guardian.full_name if child.guardian else "",
        "guardian_relationship": child.guardian.relationship_to_child if child.guardian else "",
        "guardian_phone": child.guardian.phone if child.guardian else "",
        "centre_id": child.centre_id,
        "centre_name": child.centre.name if child.centre else "",
        "centre_type": child.centre.centre_type if child.centre else "",
        "institution_id": child.institution_id,
        "institution_name": child.institution.name if child.institution else "",
        "village": child.village,
        "district": child.district,
        "registration_date": child.registration_date.isoformat(),
        "consent_given": child.consent_given,
        "dietary_preference": child.dietary_preference,
        "food_allergies": child.food_allergies,
        "monitoring_status": child.monitoring_status,
        "latest_height_cm": latest_meas.height_cm if latest_meas else None,
        "latest_weight_kg": latest_meas.weight_kg if latest_meas else None,
        "latest_measurement_date": latest_meas.measurement_date.isoformat() if latest_meas else None,
        "latest_growth_status": latest_growth.overall_status if latest_growth else "not_assessed",
        "latest_waz": latest_growth.waz if latest_growth else None,
        "latest_haz": latest_growth.haz if latest_growth else None,
        "latest_whz": latest_growth.whz if latest_growth else None,
        "latest_baz": latest_growth.baz if latest_growth else None,
        "latest_nutrition_risk": latest_nutrition.risk_level if latest_nutrition else "pending",
        "latest_anemia_status": latest_anemia.screening_status if latest_anemia else "not_screened",
        "latest_hb_g_dl": latest_anemia.altitude_adjusted_hb_g_dl if latest_anemia else None,
        "follow_up_status": latest_followup.status if latest_followup else "none",
        "open_alerts_count": open_alerts,
        "mcp_card_id": child.mother_mcp_card.id if child.mother_mcp_card else None,
        "updated_at": child.updated_at.isoformat() if child.updated_at else None,
    }


@router.get("/centres")
def list_centres(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    centres = db.query(Centre).options(joinedload(Centre.institution)).order_by(Centre.id.asc()).all()
    return {
        "centres": [
            {
                "id": c.id,
                "institution_id": c.institution_id,
                "institution_name": c.institution.name if c.institution else "",
                "code": c.code,
                "name": c.name,
                "centre_type": c.centre_type,
                "village": c.village,
                "block": c.block,
                "district": c.district,
                "altitude_meters": c.altitude_meters,
            }
            for c in centres
        ]
    }


@router.get("/institutions")
def list_institutions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    institutions = db.query(Institution).order_by(Institution.id.asc()).all()
    return {"institutions": institutions}


@router.get("/children/check-duplicate")
def check_duplicate_child(
    full_name: str = Query(..., min_length=2),
    date_of_birth: date = Query(...),
    guardian_phone: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    matches = (
        scope_children_query(db.query(Child).options(joinedload(Child.guardian), joinedload(Child.centre)), current_user)
        .filter(Child.date_of_birth == date_of_birth)
        .all()
    )
    name_norm = full_name.strip().lower()
    potential = []
    for c in matches:
        same_name = c.full_name.strip().lower() == name_norm
        same_phone = bool(guardian_phone and c.guardian and c.guardian.phone == guardian_phone.strip())
        if same_name or same_phone:
            potential.append({
                "id": c.id,
                "child_uid": c.child_uid,
                "full_name": c.full_name,
                "date_of_birth": c.date_of_birth.isoformat(),
                "centre_name": c.centre.name if c.centre else "",
                "guardian_name": c.guardian.full_name if c.guardian else "",
            })
    return {"has_duplicate": len(potential) > 0, "matches": potential}


@router.get("/children")
def list_children(
    search: str | None = None,
    age_group: str | None = None,
    centre_id: int | None = None,
    institution_id: int | None = None,
    gender: str | None = None,
    monitoring_status: str | None = None,
    follow_up_status: str | None = None,
    nutrition_status: str | None = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = scope_children_query(
        db.query(Child).options(joinedload(Child.guardian), joinedload(Child.centre), joinedload(Child.institution)),
        current_user,
    )

    if search:
        pattern = f"%{search.strip()}%"
        query = query.join(Guardian, Child.guardian_id == Guardian.id).filter(
            or_(
                Child.full_name.ilike(pattern),
                Child.child_uid.ilike(pattern),
                Child.village.ilike(pattern),
                Guardian.full_name.ilike(pattern),
            )
        )
    if centre_id is not None:
        query = query.filter(Child.centre_id == centre_id)
    if institution_id is not None:
        query = query.filter(Child.institution_id == institution_id)
    if gender:
        query = query.filter(Child.gender == gender.lower())
    if monitoring_status:
        query = query.filter(Child.monitoring_status == monitoring_status)

    order_col = {
        "full_name": Child.full_name,
        "date_of_birth": Child.date_of_birth,
        "registration_date": Child.registration_date,
        "monitoring_status": Child.monitoring_status,
        "created_at": Child.created_at,
    }.get(sort_by, Child.created_at)
    query = query.order_by(asc(order_col) if sort_dir == "asc" else desc(order_col))

    all_matching = query.all()
    serialized = [_serialize_child_summary(db, c) for c in all_matching]

    if age_group:
        serialized = [s for s in serialized if s["age_group"] == age_group]
    if follow_up_status:
        serialized = [s for s in serialized if s["follow_up_status"] == follow_up_status]
    if nutrition_status:
        serialized = [s for s in serialized if s["latest_nutrition_risk"] == nutrition_status]

    total = len(serialized)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "items": serialized[start:end],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.post("/children", status_code=status.HTTP_201_CREATED)
def register_child(
    payload: ChildCreateRequest,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    if payload.date_of_birth > date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Date of birth cannot be in the future.")

    if payload.client_temp_id:
        existing_meas = db.query(GrowthMeasurement).filter(GrowthMeasurement.client_temp_id == payload.client_temp_id).first()
        if existing_meas:
            child = ensure_child_access(db, existing_meas.child_id, current_user)
            return _serialize_child_summary(db, child)

    centre = db.query(Centre).filter(Centre.id == payload.centre_id).first()
    if not centre:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected centre does not exist.")

    # Role scoping check for worker/school staff
    if current_user.role.name in ("anganwadi_worker", "school_staff") and current_user.centre_id:
        if payload.centre_id != current_user.centre_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only register children in your assigned centre.",
            )

    # Duplicate check (exact name + DOB + centre)
    dup = (
        db.query(Child)
        .filter(
            Child.centre_id == centre.id,
            Child.date_of_birth == payload.date_of_birth,
            Child.full_name.ilike(payload.full_name.strip()),
        )
        .first()
    )
    if dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Possible duplicate child record already exists ({dup.child_uid}: {dup.full_name}).",
        )

    guardian = Guardian(
        full_name=payload.guardian_name.strip(),
        relationship_to_child=payload.guardian_relationship.strip(),
        phone=payload.guardian_phone.strip(),
        village=payload.village.strip(),
        district=payload.district.strip(),
    )
    db.add(guardian)
    db.flush()

    reg_date = payload.registration_date or date.today()
    child = Child(
        child_uid=_next_child_uid(db),
        full_name=payload.full_name.strip(),
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        guardian_id=guardian.id,
        centre_id=centre.id,
        institution_id=centre.institution_id,
        village=payload.village.strip(),
        district=payload.district.strip(),
        registration_date=reg_date,
        consent_given=payload.consent_given,
        consent_recorded_by=payload.consent_recorded_by.strip() or current_user.full_name,
        dietary_preference=payload.dietary_preference,
        food_allergies=payload.food_allergies.strip() or "None reported",
        initial_notes=payload.initial_notes.strip(),
        monitoring_status="active",
        created_by=current_user.id,
    )
    db.add(child)
    db.flush()

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="CHILD_REGISTERED",
        entity_type="child",
        entity_id=child.id,
        details={"child_uid": child.child_uid, "centre": centre.name},
    )

    # Optional initial anthropometric measurement during registration
    if payload.initial_height_cm is not None and payload.initial_weight_kg is not None:
        age_days = (reg_date - payload.date_of_birth).days
        method = payload.measurement_method or ("recumbent_length" if age_days < 731 else "standing_height")
        calc = evaluate_growth_measurement(
            dob=payload.date_of_birth,
            measurement_date=reg_date,
            gender=payload.gender,
            height_cm=payload.initial_height_cm,
            weight_kg=payload.initial_weight_kg,
            measurement_method=method,
        )
        meas = GrowthMeasurement(
            child_id=child.id,
            measurement_date=reg_date,
            age_months=calc.age_months,
            height_cm=payload.initial_height_cm,
            weight_kg=payload.initial_weight_kg,
            measurement_method=method,
            measurement_context="initial_intake",
            recorded_by_user_id=current_user.id,
            client_temp_id=payload.client_temp_id,
        )
        db.add(meas)
        db.flush()

        ga = GrowthAssessment(
            measurement_id=meas.id,
            child_id=child.id,
            assessment_date=reg_date,
            reference_standard=calc.reference_standard,
            waz=calc.waz,
            haz=calc.haz,
            whz=calc.whz,
            baz=calc.baz,
            waz_status=calc.waz_status,
            haz_status=calc.haz_status,
            whz_status=calc.whz_status,
            baz_status=calc.baz_status,
            overall_status=calc.overall_status,
            calculation_notes=calc.calculation_notes,
            explanation=calc.explanation,
            recommended_action=calc.recommended_action,
            disclaimer=calc.disclaimer,
        )
        db.add(ga)
        db.flush()
        if calc.overall_status in ("severe_concern", "moderate_concern"):
            create_alert_if_needed(
                db,
                child=child,
                category="growth_assessment_required",
                priority="high" if calc.overall_status == "severe_concern" else "medium",
                title="Initial Growth Assessment Flagged",
                reason=calc.explanation,
                rule_reference=calc.reference_standard,
                recommended_action=calc.recommended_action,
                source_type="growth_assessment",
                source_id=ga.id,
                assigned_to_user_id=current_user.id,
            )

    db.commit()
    child = ensure_child_access(db, child.id, current_user)
    return _serialize_child_summary(db, child)


@router.get("/children/{child_id}")
def get_child_profile(
    child_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    summary = _serialize_child_summary(db, child)

    measurements = (
        db.query(GrowthMeasurement)
        .options(joinedload(GrowthMeasurement.assessment), joinedload(GrowthMeasurement.recorded_by))
        .filter(GrowthMeasurement.child_id == child.id)
        .order_by(GrowthMeasurement.measurement_date.asc(), GrowthMeasurement.id.asc())
        .all()
    )
    nutrition = (
        db.query(NutritionAssessment)
        .filter(NutritionAssessment.child_id == child.id)
        .order_by(NutritionAssessment.assessment_date.desc(), NutritionAssessment.id.desc())
        .all()
    )
    screenings = (
        db.query(AnemiaScreening)
        .options(joinedload(AnemiaScreening.recorded_by))
        .filter(AnemiaScreening.child_id == child.id)
        .order_by(AnemiaScreening.screening_date.desc(), AnemiaScreening.id.desc())
        .all()
    )
    alerts = (
        db.query(Alert)
        .options(joinedload(Alert.assigned_to))
        .filter(Alert.child_id == child.id)
        .order_by(Alert.created_at.desc())
        .all()
    )
    follow_ups = (
        db.query(FollowUp)
        .options(joinedload(FollowUp.assigned_to))
        .filter(FollowUp.child_id == child.id)
        .order_by(FollowUp.scheduled_date.desc(), FollowUp.id.desc())
        .all()
    )
    timeline = (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.actor))
        .filter(ActivityLog.child_id == child.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(40)
        .all()
    )

    return {
        "child": {
            **summary,
            "consent_recorded_by": child.consent_recorded_by,
            "initial_notes": child.initial_notes,
        },
        "measurements": [
            {
                "id": m.id,
                "child_id": m.child_id,
                "measurement_date": m.measurement_date.isoformat(),
                "age_months": m.age_months,
                "height_cm": m.height_cm,
                "weight_kg": m.weight_kg,
                "measurement_method": m.measurement_method,
                "measurement_context": m.measurement_context,
                "recorded_by_name": m.recorded_by.full_name if m.recorded_by else "System",
                "created_at": m.created_at.isoformat(),
                "assessment": {
                    "id": m.assessment.id,
                    "reference_standard": m.assessment.reference_standard,
                    "waz": m.assessment.waz,
                    "haz": m.assessment.haz,
                    "whz": m.assessment.whz,
                    "baz": m.assessment.baz,
                    "waz_status": m.assessment.waz_status,
                    "haz_status": m.assessment.haz_status,
                    "whz_status": m.assessment.whz_status,
                    "baz_status": m.assessment.baz_status,
                    "overall_status": m.assessment.overall_status,
                    "calculation_notes": m.assessment.calculation_notes,
                    "explanation": m.assessment.explanation,
                    "recommended_action": m.assessment.recommended_action,
                    "disclaimer": m.assessment.disclaimer,
                }
                if m.assessment
                else None,
            }
            for m in measurements
        ],
        "nutrition_assessments": [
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
            for n in nutrition
        ],
        "anemia_screenings": [
            {
                "id": s.id,
                "screening_date": s.screening_date.isoformat(),
                "hemoglobin_value": s.hemoglobin_value,
                "unit": s.unit,
                "normalized_hb_g_dl": s.normalized_hb_g_dl,
                "altitude_meters": s.altitude_meters,
                "altitude_adjusted_hb_g_dl": s.altitude_adjusted_hb_g_dl,
                "testing_method": s.testing_method,
                "threshold_used": s.threshold_used,
                "reference_standard": s.reference_standard,
                "screening_status": s.screening_status,
                "verification_status": s.verification_status,
                "recommended_follow_up": s.recommended_follow_up,
                "notes": s.notes,
                "recorded_by_name": s.recorded_by.full_name if s.recorded_by else "Clinician",
            }
            for s in screenings
        ],
        "alerts": [
            {
                "id": a.id,
                "category": a.category,
                "priority": a.priority,
                "title": a.title,
                "reason": a.reason,
                "rule_reference": a.rule_reference,
                "recommended_action": a.recommended_action,
                "status": a.status,
                "assigned_to_name": a.assigned_to.full_name if a.assigned_to else "Unassigned",
                "created_at": a.created_at.isoformat(),
            }
            for a in alerts
        ],
        "follow_ups": [
            {
                "id": f.id,
                "alert_id": f.alert_id,
                "scheduled_date": f.scheduled_date.isoformat(),
                "status": f.status,
                "priority": f.priority,
                "action_plan": f.action_plan,
                "notes": f.notes,
                "outcome": f.outcome,
                "assigned_to_name": f.assigned_to.full_name if f.assigned_to else "Unassigned",
                "history": f.history,
                "completed_at": f.completed_at.isoformat() if f.completed_at else None,
            }
            for f in follow_ups
        ],
        "timeline": [
            {
                "id": t.id,
                "action": t.action,
                "entity_type": t.entity_type,
                "actor_name": t.actor.full_name if t.actor else "System",
                "details": t.details,
                "created_at": t.created_at.isoformat(),
            }
            for t in timeline
        ],
    }


@router.put("/children/{child_id}")
def update_child(
    child_id: int,
    payload: ChildUpdateRequest,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    if payload.updated_at and child.updated_at:
        server_ts = child.updated_at.replace(tzinfo=timezone.utc) if child.updated_at.tzinfo is None else child.updated_at
        client_ts = payload.updated_at.replace(tzinfo=timezone.utc) if payload.updated_at.tzinfo is None else payload.updated_at
        if client_ts < server_ts:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Conflict detected: server holds a newer update for this child record.",
            )

    if payload.full_name is not None:
        child.full_name = payload.full_name.strip()
    if payload.village is not None:
        child.village = payload.village.strip()
    if payload.district is not None:
        child.district = payload.district.strip()
    if payload.dietary_preference is not None:
        child.dietary_preference = payload.dietary_preference
    if payload.food_allergies is not None:
        child.food_allergies = payload.food_allergies.strip()
    if payload.initial_notes is not None:
        child.initial_notes = payload.initial_notes.strip()
    if payload.monitoring_status is not None:
        child.monitoring_status = payload.monitoring_status
    if child.guardian:
        if payload.guardian_name is not None:
            child.guardian.full_name = payload.guardian_name.strip()
        if payload.guardian_phone is not None:
            child.guardian.phone = payload.guardian_phone.strip()

    child.updated_at = datetime.now(timezone.utc)
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="CHILD_UPDATED",
        entity_type="child",
        entity_id=child.id,
        details={},
    )
    db.commit()
    return _serialize_child_summary(db, child)
