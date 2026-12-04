from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles
from app.assessments.growth_engine import evaluate_growth_measurement, get_who_reference_curve
from app.database.session import get_db
from app.models.models import GrowthAssessment, GrowthMeasurement, User
from app.schemas.schemas import GrowthMeasurementCreate
from app.services.alert_service import create_alert_if_needed, log_activity

router = APIRouter(prefix="/api/growth", tags=["Growth Monitoring"])


@router.post("/measurements", status_code=status.HTTP_201_CREATED)
def record_growth_measurement(
    payload: GrowthMeasurementCreate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, payload.child_id, current_user)

    if payload.client_temp_id:
        existing = db.query(GrowthMeasurement).filter(GrowthMeasurement.client_temp_id == payload.client_temp_id).first()
        if existing:
            return {"message": "Measurement already synchronized.", "measurement_id": existing.id}

    if payload.measurement_date < child.date_of_birth:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Measurement date cannot be before child's date of birth.",
        )
    if payload.measurement_date > date.today() + timedelta(days=1):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Measurement date cannot be in the future.",
        )

    prev_max_row = (
        db.query(GrowthMeasurement)
        .filter(
            GrowthMeasurement.child_id == child.id,
            GrowthMeasurement.measurement_date <= payload.measurement_date,
        )
        .order_by(GrowthMeasurement.height_cm.desc())
        .first()
    )
    if prev_max_row and payload.height_cm < prev_max_row.height_cm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Current height ({payload.height_cm} cm) must be greater than or equal to "
                f"previous recorded height ({prev_max_row.height_cm} cm); height cannot decrease."
            ),
        )

    previous_meas = (
        db.query(GrowthMeasurement)
        .filter(GrowthMeasurement.child_id == child.id)
        .order_by(GrowthMeasurement.measurement_date.desc(), GrowthMeasurement.id.desc())
        .first()
    )

    calc = evaluate_growth_measurement(
        dob=child.date_of_birth,
        measurement_date=payload.measurement_date,
        gender=child.gender,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        measurement_method=payload.measurement_method,
    )

    meas = GrowthMeasurement(
        child_id=child.id,
        measurement_date=payload.measurement_date,
        age_months=calc.age_months,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        measurement_method=payload.measurement_method,
        measurement_context=payload.measurement_context,
        recorded_by_user_id=current_user.id,
        client_temp_id=payload.client_temp_id,
    )
    db.add(meas)
    db.flush()

    ga = GrowthAssessment(
        measurement_id=meas.id,
        child_id=child.id,
        assessment_date=payload.measurement_date,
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

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="GROWTH_MEASUREMENT_RECORDED",
        entity_type="growth_measurement",
        entity_id=meas.id,
        details={
            "height_cm": payload.height_cm,
            "weight_kg": payload.weight_kg,
            "overall_status": calc.overall_status,
            "waz": calc.waz,
            "haz": calc.haz,
            "whz": calc.whz,
            "baz": calc.baz,
        },
    )

    if calc.overall_status in ("severe_concern", "moderate_concern"):
        create_alert_if_needed(
            db,
            child=child,
            category="growth_assessment_required",
            priority="high" if calc.overall_status == "severe_concern" else "medium",
            title="WHO Growth Indicator Flagged" if calc.overall_status == "moderate_concern" else "Severe Growth Indicator Flagged",
            reason=calc.explanation,
            rule_reference=calc.reference_standard,
            recommended_action=calc.recommended_action,
            source_type="growth_assessment",
            source_id=ga.id,
            assigned_to_user_id=current_user.id,
        )

    db.commit()

    if previous_meas is not None:
        height_diff = round(float(meas.height_cm) - float(previous_meas.height_cm), 2)
        trend = "increased" if height_diff > 0 else ("no_change" if height_diff == 0 else "decreased")
        height_comparison = {
            "has_previous": True,
            "previous_height_cm": previous_meas.height_cm,
            "previous_date": previous_meas.measurement_date.isoformat(),
            "new_height_cm": meas.height_cm,
            "current_date": meas.measurement_date.isoformat(),
            "height_growth_cm": height_diff,
            "trend": trend,
            "message": (
                f"Height increased by +{height_diff} cm"
                if height_diff > 0
                else ("No change in height" if height_diff == 0 else f"Height lower by {height_diff} cm — please verify")
            ),
        }
    else:
        height_comparison = {
            "has_previous": False,
            "previous_height_cm": None,
            "previous_date": None,
            "new_height_cm": meas.height_cm,
            "current_date": meas.measurement_date.isoformat(),
            "height_growth_cm": None,
            "trend": "first_measurement",
            "message": "No previous record available",
        }

    return {
        "measurement": {
            "id": meas.id,
            "child_id": meas.child_id,
            "measurement_date": meas.measurement_date.isoformat(),
            "age_months": meas.age_months,
            "height_cm": meas.height_cm,
            "weight_kg": meas.weight_kg,
            "measurement_method": meas.measurement_method,
            "measurement_context": meas.measurement_context,
            "recorded_by_name": current_user.full_name,
        },
        "assessment": {
            "id": ga.id,
            "reference_standard": ga.reference_standard,
            "waz": ga.waz,
            "haz": ga.haz,
            "whz": ga.whz,
            "baz": ga.baz,
            "waz_status": ga.waz_status,
            "haz_status": ga.haz_status,
            "whz_status": ga.whz_status,
            "baz_status": ga.baz_status,
            "overall_status": ga.overall_status,
            "calculation_notes": ga.calculation_notes,
            "explanation": ga.explanation,
            "recommended_action": ga.recommended_action,
            "disclaimer": ga.disclaimer,
        },
        "height_comparison": height_comparison,
    }


@router.get("/children/{child_id}")
def get_child_growth_history(
    child_id: int,
    period_months: int | None = Query(default=None, ge=1, le=228),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    query = (
        db.query(GrowthMeasurement)
        .options(joinedload(GrowthMeasurement.assessment), joinedload(GrowthMeasurement.recorded_by))
        .filter(GrowthMeasurement.child_id == child.id)
    )
    if period_months is not None:
        cutoff = date.today() - timedelta(days=period_months * 30)
        query = query.filter(GrowthMeasurement.measurement_date >= cutoff)
    measurements = query.order_by(GrowthMeasurement.measurement_date.asc(), GrowthMeasurement.id.asc()).all()

    return {
        "child_id": child.id,
        "child_uid": child.child_uid,
        "full_name": child.full_name,
        "gender": child.gender,
        "measurements": [
            {
                "id": m.id,
                "measurement_date": m.measurement_date.isoformat(),
                "age_months": m.age_months,
                "height_cm": m.height_cm,
                "weight_kg": m.weight_kg,
                "measurement_method": m.measurement_method,
                "measurement_context": m.measurement_context,
                "recorded_by_name": m.recorded_by.full_name if m.recorded_by else "System",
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
    }


@router.get("/children/{child_id}/analysis")
def get_child_growth_analysis(
    child_id: int,
    period_months: int | None = Query(default=None, ge=1, le=228),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    history = get_child_growth_history(child_id=child_id, period_months=period_months, current_user=current_user, db=db)
    measurements = history["measurements"]
    if not measurements:
        return {
            **history,
            "latest_assessment": None,
            "velocity": None,
            "weight_reference_curve": [],
            "height_reference_curve": [],
        }

    min_age = max(0, int(measurements[0]["age_months"]) - 3)
    max_age = min(228, int(measurements[-1]["age_months"]) + 6)
    weight_curve = get_who_reference_curve(history["gender"], "weight", min_age, max_age)
    height_curve = get_who_reference_curve(history["gender"], "height", min_age, max_age)

    velocity = None
    if len(measurements) >= 2:
        prev = measurements[-2]
        curr = measurements[-1]
        dt_days = max(1, (date.fromisoformat(curr["measurement_date"]) - date.fromisoformat(prev["measurement_date"])).days)
        months_diff = dt_days / 30.4375
        velocity = {
            "weight_change_kg": round(curr["weight_kg"] - prev["weight_kg"], 2),
            "height_change_cm": round(curr["height_cm"] - prev["height_cm"], 2),
            "months_between": round(months_diff, 1),
        }

    return {
        **history,
        "latest_assessment": measurements[-1]["assessment"],
        "velocity": velocity,
        "weight_reference_curve": weight_curve,
        "height_reference_curve": height_curve,
    }
