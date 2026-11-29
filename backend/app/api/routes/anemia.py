from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles, scope_children_query
from app.assessments.anemia_engine import evaluate_anemia_screening
from app.database.session import get_db
from app.models.models import AnemiaScreening, Child, User
from app.schemas.schemas import AnemiaScreeningCreate
from app.services.alert_service import create_alert_if_needed, log_activity

router = APIRouter(prefix="/api/anemia", tags=["Anemia Screening"])


@router.post("/screenings", status_code=status.HTTP_201_CREATED)
def record_anemia_screening(
    payload: AnemiaScreeningCreate,
    current_user: User = Depends(require_roles("healthcare_professional", "administrator")),
    db: Session = Depends(get_db),
):
    """Record an authorized hemoglobin screening (restricted to healthcare professionals and administrators)."""
    child = ensure_child_access(db, payload.child_id, current_user)
    if payload.screening_date < child.date_of_birth or payload.screening_date > date.today() + timedelta(days=1):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Screening date must be between date of birth and today.",
        )

    if payload.unit == "g/dL" and (payload.hemoglobin_value < 2.0 or payload.hemoglobin_value > 22.0):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hemoglobin in g/dL must be between 2.0 and 22.0.")
    if payload.unit == "g/L" and (payload.hemoglobin_value < 20.0 or payload.hemoglobin_value > 220.0):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hemoglobin in g/L must be between 20 and 220.")

    age_months = round(max(0, (payload.screening_date - child.date_of_birth).days) / 30.4375, 1)
    altitude_m = child.centre.altitude_meters if child.centre else 45.0

    eval_res = evaluate_anemia_screening(
        age_months=age_months,
        gender=child.gender,
        hemoglobin_value=payload.hemoglobin_value,
        unit=payload.unit,
        altitude_meters=altitude_m,
    )

    verification_status = (
        "verified_by_clinician" if current_user.role.name == "healthcare_professional" else "pending_clinician_verification"
    )

    screening = AnemiaScreening(
        child_id=child.id,
        screening_date=payload.screening_date,
        hemoglobin_value=payload.hemoglobin_value,
        unit=payload.unit,
        normalized_hb_g_dl=eval_res.normalized_hb_g_dl,
        altitude_meters=altitude_m,
        altitude_adjusted_hb_g_dl=eval_res.altitude_adjusted_hb_g_dl,
        testing_method=payload.testing_method,
        threshold_used=eval_res.threshold_used,
        reference_standard=eval_res.reference_standard,
        screening_status=eval_res.screening_status,
        verification_status=verification_status,
        recommended_follow_up=eval_res.recommended_follow_up,
        notes=payload.notes.strip(),
        recorded_by_user_id=current_user.id,
    )
    db.add(screening)
    db.flush()

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="ANEMIA_SCREENING_RECORDED",
        entity_type="anemia_screening",
        entity_id=screening.id,
        details={
            "adjusted_hb_g_dl": eval_res.altitude_adjusted_hb_g_dl,
            "screening_status": eval_res.screening_status,
        },
    )

    if eval_res.screening_status != "within_reference":
        priority = "high" if eval_res.screening_status in ("severe_concern", "moderate_concern") else "medium"
        create_alert_if_needed(
            db,
            child=child,
            category="screening_result_requiring_review",
            priority=priority,
            title=f"Hemoglobin Screening Review ({eval_res.screening_status.replace('_', ' ').title()})",
            reason=(
                f"Adjusted Hb {eval_res.altitude_adjusted_hb_g_dl:.1f} g/dL below WHO 2024 reference ({eval_res.threshold_used})."
            ),
            rule_reference=eval_res.reference_standard,
            recommended_action=eval_res.recommended_follow_up,
            source_type="anemia_screening",
            source_id=screening.id,
            assigned_to_user_id=current_user.id,
        )

    db.commit()
    return {
        "id": screening.id,
        "child_id": child.id,
        "child_uid": child.child_uid,
        "child_name": child.full_name,
        "screening_date": screening.screening_date.isoformat(),
        "hemoglobin_value": screening.hemoglobin_value,
        "unit": screening.unit,
        "normalized_hb_g_dl": screening.normalized_hb_g_dl,
        "altitude_meters": screening.altitude_meters,
        "altitude_adjusted_hb_g_dl": screening.altitude_adjusted_hb_g_dl,
        "testing_method": screening.testing_method,
        "threshold_used": screening.threshold_used,
        "reference_standard": screening.reference_standard,
        "screening_status": screening.screening_status,
        "verification_status": screening.verification_status,
        "recommended_follow_up": screening.recommended_follow_up,
        "notes": screening.notes,
        "recorded_by_name": current_user.full_name,
        "disclaimer": "Screening record only; not a diagnostic medical device. Does not prescribe iron supplementation or dosage.",
    }


@router.get("/children/{child_id}")
def get_child_anemia_history(
    child_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    screenings = (
        db.query(AnemiaScreening)
        .options(joinedload(AnemiaScreening.recorded_by))
        .filter(AnemiaScreening.child_id == child.id)
        .order_by(AnemiaScreening.screening_date.desc(), AnemiaScreening.id.desc())
        .all()
    )
    return {
        "child_id": child.id,
        "child_uid": child.child_uid,
        "full_name": child.full_name,
        "screenings": [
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
    }


@router.get("/overview")
def get_anemia_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child_ids = [c.id for c in scope_children_query(db.query(Child), current_user).all()]
    screenings = (
        db.query(AnemiaScreening)
        .options(joinedload(AnemiaScreening.child).joinedload(Child.centre), joinedload(AnemiaScreening.recorded_by))
        .filter(AnemiaScreening.child_id.in_(child_ids) if child_ids else False)
        .order_by(AnemiaScreening.screening_date.desc(), AnemiaScreening.id.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": s.id,
                "child_id": s.child_id,
                "child_uid": s.child.child_uid,
                "child_name": s.child.full_name,
                "centre_name": s.child.centre.name if s.child.centre else "",
                "screening_date": s.screening_date.isoformat(),
                "normalized_hb_g_dl": s.normalized_hb_g_dl,
                "altitude_adjusted_hb_g_dl": s.altitude_adjusted_hb_g_dl,
                "testing_method": s.testing_method,
                "threshold_used": s.threshold_used,
                "screening_status": s.screening_status,
                "verification_status": s.verification_status,
                "recommended_follow_up": s.recommended_follow_up,
                "recorded_by_name": s.recorded_by.full_name if s.recorded_by else "Clinician",
            }
            for s in screenings
        ]
    }
