from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles
from app.assessments.mcp_engine import (
    CHILD_VACCINE_TEMPLATE,
    MOTHER_VACCINE_TEMPLATE,
    calculate_edd,
    evaluate_maternal_blood_test,
)
from app.database.session import get_db
from app.models.models import (
    AnonymousDonation,
    Centre,
    Child,
    GrowthAssessment,
    MaternalBloodTest,
    MCPCard,
    Notification,
    NutritionAssessment,
    User,
    VaccinationRecord,
)
from app.schemas.schemas import (
    AnonymousDonationCreate,
    MaternalBloodTestCreate,
    MCPCardCreate,
    MotherMCPCardUpdate,
    VaccinationCreate,
    VaccinationUpdate,
)
from app.services.alert_service import log_activity

router = APIRouter(prefix="/api", tags=["MCP Card, Immunizations & Donations"])


def _next_mcp_uid(db: Session) -> str:
    year = date.today().year
    last = db.query(MCPCard).order_by(MCPCard.id.desc()).first()
    seq = (last.id + 1) if last else 1
    candidate = f"MCP-{year}-{seq:04d}"
    while db.query(MCPCard).filter(MCPCard.mcp_uid == candidate).first():
        seq += 1
        candidate = f"MCP-{year}-{seq:04d}"
    return candidate


def _scope_mcp_query(query, current_user: User):
    role_name = current_user.role.name if current_user.role else ""
    if role_name in ("administrator", "healthcare_professional"):
        return query
    if current_user.centre_id is not None:
        return query.filter(MCPCard.centre_id == current_user.centre_id)
    return query


def _ensure_mcp_access(db: Session, card_id: int, current_user: User) -> MCPCard:
    card = (
        _scope_mcp_query(
            db.query(MCPCard).options(
                joinedload(MCPCard.centre),
                joinedload(MCPCard.child),
                joinedload(MCPCard.blood_tests),
                joinedload(MCPCard.vaccinations),
            ),
            current_user,
        )
        .filter(MCPCard.id == card_id)
        .first()
    )
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MCP Card not found or access denied.")
    return card


def generate_child_vaccines_for_card(db: Session, card: MCPCard, child: Child) -> None:
    """Populate the 4 core childhood vaccines (BCG, OPV, Pentavalent, MR) starting from birth."""
    existing_codes = {
        v.vaccine_code for v in card.vaccinations if v.beneficiary_type == "child"
    }
    today = date.today()
    for tmpl in CHILD_VACCINE_TEMPLATE:
        if tmpl["female_only"] and child.gender.lower() != "female":
            continue
        if tmpl["vaccine_code"] in existing_codes:
            continue
        due = child.date_of_birth + timedelta(days=tmpl["offset_days"])
        initial_status = "overdue" if due < today else "due"
        db.add(
            VaccinationRecord(
                mcp_card_id=card.id,
                beneficiary_type="child",
                vaccine_code=tmpl["vaccine_code"],
                vaccine_name=tmpl["vaccine_name"],
                protects_against=tmpl["protects_against"],
                age_milestone=tmpl["age_milestone"],
                is_major=tmpl["is_major"],
                due_date=due,
                status=initial_status,
            )
        )


def generate_mother_vaccines_for_card(db: Session, card: MCPCard) -> None:
    existing_codes = {
        v.vaccine_code for v in card.vaccinations if v.beneficiary_type == "mother"
    }
    today = date.today()
    for tmpl in MOTHER_VACCINE_TEMPLATE:
        if tmpl["vaccine_code"] in existing_codes:
            continue
        due = card.lmp_date + timedelta(days=tmpl["offset_days"])
        initial_status = "overdue" if due < today else "due"
        db.add(
            VaccinationRecord(
                mcp_card_id=card.id,
                beneficiary_type="mother",
                vaccine_code=tmpl["vaccine_code"],
                vaccine_name=tmpl["vaccine_name"],
                protects_against=tmpl["protects_against"],
                age_milestone=tmpl["age_milestone"],
                is_major=tmpl["is_major"],
                due_date=due,
                status=initial_status,
            )
        )


def _serialize_mcp_card(db: Session, card: MCPCard) -> dict[str, Any]:
    today = date.today()
    gestational_weeks = max(0, min(42, (today - card.lmp_date).days // 7)) if card.pregnancy_status == "pregnant" else None

    mother_vax = [v for v in card.vaccinations if v.beneficiary_type == "mother"]
    child_vax = [v for v in card.vaccinations if v.beneficiary_type == "child"]

    tests = sorted(card.blood_tests, key=lambda t: (t.test_date, t.id), reverse=True)
    latest_test = tests[0] if tests else None

    child_summary = None
    if card.child:
        c = card.child
        latest_growth = (
            db.query(GrowthAssessment)
            .filter(GrowthAssessment.child_id == c.id)
            .order_by(GrowthAssessment.assessment_date.desc(), GrowthAssessment.id.desc())
            .first()
        )
        latest_nut = (
            db.query(NutritionAssessment)
            .filter(NutritionAssessment.child_id == c.id)
            .order_by(NutritionAssessment.assessment_date.desc(), NutritionAssessment.id.desc())
            .first()
        )
        child_summary = {
            "id": c.id,
            "child_uid": c.child_uid,
            "full_name": c.full_name,
            "date_of_birth": c.date_of_birth.isoformat(),
            "gender": c.gender,
            "age_months": round(max(0, (today - c.date_of_birth).days) / 30.4375, 1),
            "dietary_preference": c.dietary_preference,
            "latest_growth_status": latest_growth.overall_status if latest_growth else "not_assessed",
            "latest_waz": latest_growth.waz if latest_growth else None,
            "latest_haz": latest_growth.haz if latest_growth else None,
            "latest_whz": latest_growth.whz if latest_growth else None,
            "latest_nutrition_risk": latest_nut.risk_level if latest_nut else "pending",
            "latest_dietary_diversity_score": latest_nut.dietary_diversity_score if latest_nut else None,
            "nutrition_recommendations": latest_nut.recommendations if latest_nut else [],
        }

    def _ser_vax(v: VaccinationRecord) -> dict[str, Any]:
        return {
            "id": v.id,
            "mcp_card_id": v.mcp_card_id,
            "beneficiary_type": v.beneficiary_type,
            "vaccine_code": v.vaccine_code,
            "vaccine_name": v.vaccine_name,
            "protects_against": v.protects_against,
            "age_milestone": v.age_milestone,
            "is_major": v.is_major,
            "due_date": v.due_date.isoformat() if v.due_date else None,
            "given_date": v.given_date.isoformat() if v.given_date else None,
            "status": v.status,
            "batch_number": v.batch_number,
            "notes": v.notes,
        }

    def _ser_test(t: MaternalBloodTest) -> dict[str, Any]:
        return {
            "id": t.id,
            "test_date": t.test_date.isoformat(),
            "trimester": t.trimester,
            "bp_systolic": t.bp_systolic,
            "bp_diastolic": t.bp_diastolic,
            "bp_status": t.bp_status,
            "glucose_test_type": t.glucose_test_type,
            "blood_glucose_mg_dl": t.blood_glucose_mg_dl,
            "diabetes_status": t.diabetes_status,
            "urine_albumin": t.urine_albumin,
            "urine_sugar": t.urine_sugar,
            "urine_test_status": t.urine_test_status,
            "notes": t.notes,
        }

    return {
        "id": card.id,
        "mcp_uid": card.mcp_uid,
        "centre_id": card.centre_id,
        "centre_name": card.centre.name if card.centre else "",
        "child_id": card.child_id,
        "mother": {
            "name": card.mother_name,
            "age": card.mother_age,
            "phone": card.mother_phone,
            "blood_group": card.blood_group,
            "height_cm": card.mother_height_cm,
            "pre_pregnancy_weight_kg": card.pre_pregnancy_weight_kg,
            "lmp_date": card.lmp_date.isoformat(),
            "edd_date": card.edd_date.isoformat(),
            "gestational_weeks": gestational_weeks,
            "gravida": card.gravida,
            "parity": card.parity,
            "miscarriages": card.miscarriages,
            "previous_children_count": card.previous_children_count,
            "previous_children": card.previous_children or [],
            "pregnancy_status": card.pregnancy_status,
            "high_risk_notes": card.high_risk_notes,
            "has_low_hemoglobin": card.has_low_hemoglobin,
            "has_bone_problem": card.has_bone_problem,
            "iron_medication_provided": card.iron_medication_provided,
            "calcium_medication_provided": card.calcium_medication_provided,
        },
        "child": child_summary,
        "child_nutrition": {
            "breastfed_within_1hr": card.breastfed_within_1hr,
            "exclusive_breastfeeding_months": card.exclusive_breastfeeding_months,
            "complementary_feeding_started": card.complementary_feeding_started,
            "vitamin_a_doses_given": card.vitamin_a_doses_given,
            "ifa_syrup_active": card.ifa_syrup_active,
            "nutrition_notes": card.nutrition_notes,
        },
        "latest_blood_test": _ser_test(latest_test) if latest_test else None,
        "blood_tests": [_ser_test(t) for t in tests],
        "mother_vaccinations": [_ser_vax(v) for v in sorted(mother_vax, key=lambda x: x.id)],
        "child_vaccinations": [_ser_vax(v) for v in sorted(child_vax, key=lambda x: x.id)],
        "vaccine_summary": {
            "mother_given": sum(1 for v in mother_vax if v.status == "given"),
            "mother_total": len(mother_vax),
            "child_given": sum(1 for v in child_vax if v.status == "given"),
            "child_total": len(child_vax),
            "child_overdue": sum(1 for v in child_vax if v.status == "overdue"),
        },
        "created_at": card.created_at.isoformat(),
        "updated_at": card.updated_at.isoformat(),
    }


@router.get("/mcp-cards")
def list_mcp_cards(
    search: str | None = None,
    child_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _scope_mcp_query(
        db.query(MCPCard).options(
            joinedload(MCPCard.centre),
            joinedload(MCPCard.child),
            joinedload(MCPCard.blood_tests),
            joinedload(MCPCard.vaccinations),
        ),
        current_user,
    )
    if child_id is not None:
        query = query.filter(MCPCard.child_id == child_id)
    cards = query.order_by(MCPCard.id.desc()).all()
    if search:
        s = search.strip().lower()
        cards = [
            c for c in cards
            if s in c.mother_name.lower()
            or s in c.mcp_uid.lower()
            or (c.child and s in c.child.full_name.lower())
        ]
    return {"items": [_serialize_mcp_card(db, c) for c in cards]}


@router.get("/mcp-cards/{card_id}")
def get_mcp_card(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    card = _ensure_mcp_access(db, card_id, current_user)
    return _serialize_mcp_card(db, card)


@router.post("/mcp-cards", status_code=status.HTTP_201_CREATED)
def create_mcp_card(
    payload: MCPCardCreate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    centre = db.query(Centre).filter(Centre.id == payload.centre_id).first()
    if not centre:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Centre not found.")
    if current_user.role and current_user.role.name == "anganwadi_worker" and current_user.centre_id:
        if payload.centre_id != current_user.centre_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot create MCP Card outside assigned centre.")

    linked_child = None
    if payload.child_id is not None:
        linked_child = ensure_child_access(db, payload.child_id, current_user)
        existing = db.query(MCPCard).filter(MCPCard.child_id == payload.child_id).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This child is already linked to an MCP Card.")

    edd = payload.edd_date or calculate_edd(payload.lmp_date)
    prev_children_data = [ch.model_dump() for ch in payload.previous_children]
    prev_count = max(payload.previous_children_count, len(prev_children_data))
    iron_med = payload.iron_medication_provided or payload.has_low_hemoglobin
    calcium_med = payload.calcium_medication_provided or payload.has_bone_problem

    card = MCPCard(
        mcp_uid=_next_mcp_uid(db),
        centre_id=payload.centre_id,
        child_id=payload.child_id,
        mother_name=payload.mother_name.strip(),
        mother_age=payload.mother_age,
        mother_phone=payload.mother_phone.strip(),
        blood_group=payload.blood_group.strip(),
        mother_height_cm=payload.mother_height_cm,
        pre_pregnancy_weight_kg=payload.pre_pregnancy_weight_kg,
        lmp_date=payload.lmp_date,
        edd_date=edd,
        gravida=payload.gravida,
        parity=max(payload.parity, prev_count),
        miscarriages=payload.miscarriages,
        previous_children_count=prev_count,
        previous_children=prev_children_data,
        pregnancy_status="delivered" if linked_child else payload.pregnancy_status,
        high_risk_notes=payload.high_risk_notes.strip(),
        has_low_hemoglobin=payload.has_low_hemoglobin,
        has_bone_problem=payload.has_bone_problem,
        iron_medication_provided=iron_med,
        calcium_medication_provided=calcium_med,
        breastfed_within_1hr=payload.breastfed_within_1hr,
        exclusive_breastfeeding_months=payload.exclusive_breastfeeding_months,
        complementary_feeding_started=payload.complementary_feeding_started,
        vitamin_a_doses_given=payload.vitamin_a_doses_given,
        ifa_syrup_active=payload.ifa_syrup_active,
        nutrition_notes=payload.nutrition_notes.strip(),
        created_by_user_id=current_user.id,
    )
    db.add(card)
    db.flush()

    generate_mother_vaccines_for_card(db, card)
    if linked_child:
        generate_child_vaccines_for_card(db, card, linked_child)

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=payload.child_id,
        action="mcp_card_created",
        entity_type="mcp_card",
        entity_id=card.id,
        details={"mcp_uid": card.mcp_uid, "mother_name": card.mother_name},
    )
    db.commit()
    db.expire(card)
    return _serialize_mcp_card(db, _ensure_mcp_access(db, card.id, current_user))


@router.patch("/mcp-cards/{card_id}")
def update_mcp_card(
    card_id: int,
    payload: MotherMCPCardUpdate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    card = _ensure_mcp_access(db, card_id, current_user)
    updates = payload.model_dump(exclude_unset=True)

    linked_child = None
    if "child_id" in updates and updates["child_id"] is not None:
        linked_child = ensure_child_access(db, updates["child_id"], current_user)
        other = db.query(MCPCard).filter(MCPCard.child_id == updates["child_id"], MCPCard.id != card.id).first()
        if other:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Child already linked to another MCP Card.")

    for key, val in updates.items():
        setattr(card, key, val)

    if card.has_low_hemoglobin and "iron_medication_provided" not in updates:
        card.iron_medication_provided = True
    if card.has_bone_problem and "calcium_medication_provided" not in updates:
        card.calcium_medication_provided = True

    if "lmp_date" in updates and "edd_date" not in updates and card.lmp_date:
        card.edd_date = calculate_edd(card.lmp_date)

    if linked_child:
        if card.pregnancy_status == "pregnant":
            card.pregnancy_status = "delivered"
        generate_child_vaccines_for_card(db, card, linked_child)

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=card.child_id,
        action="mcp_card_updated",
        entity_type="mcp_card",
        entity_id=card.id,
        details={"updated_fields": list(updates.keys())},
    )
    db.commit()
    db.expire(card)
    return _serialize_mcp_card(db, _ensure_mcp_access(db, card.id, current_user))


@router.post("/mcp-cards/{card_id}/blood-tests", status_code=status.HTTP_201_CREATED)
def add_maternal_blood_test(
    card_id: int,
    payload: MaternalBloodTestCreate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    card = _ensure_mcp_access(db, card_id, current_user)
    eval_res = evaluate_maternal_blood_test(
        bp_systolic=payload.bp_systolic,
        bp_diastolic=payload.bp_diastolic,
        glucose_test_type=payload.glucose_test_type,
        blood_glucose_mg_dl=payload.blood_glucose_mg_dl,
        urine_albumin=payload.urine_albumin,
        urine_sugar=payload.urine_sugar,
    )
    test = MaternalBloodTest(
        mcp_card_id=card.id,
        test_date=payload.test_date,
        trimester=payload.trimester,
        bp_systolic=payload.bp_systolic,
        bp_diastolic=payload.bp_diastolic,
        bp_status=eval_res.bp_status,
        glucose_test_type=payload.glucose_test_type,
        blood_glucose_mg_dl=payload.blood_glucose_mg_dl,
        diabetes_status=eval_res.diabetes_status,
        urine_albumin=payload.urine_albumin,
        urine_sugar=payload.urine_sugar,
        urine_test_status=eval_res.urine_test_status,
        notes=payload.notes.strip() or eval_res.summary_note,
        recorded_by_user_id=current_user.id,
    )
    db.add(test)

    if (
        eval_res.bp_status == "high_bp_risk"
        or eval_res.diabetes_status != "normal"
        or eval_res.urine_test_status in ("proteinuria_risk", "glycosuria_risk", "abnormal")
    ):
        db.add(
            Notification(
                user_id=current_user.id,
                child_id=card.child_id,
                title=f"Maternal BP / Diabetes / Urine Alert ({card.mother_name})",
                message=eval_res.summary_note,
                notification_type="in_app",
                is_simulated=True,
            )
        )

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=card.child_id,
        action="maternal_bp_diabetes_logged",
        entity_type="mcp_card",
        entity_id=card.id,
        details={
            "bp": f"{payload.bp_systolic}/{payload.bp_diastolic}",
            "blood_glucose_mg_dl": payload.blood_glucose_mg_dl,
            "diabetes_status": eval_res.diabetes_status,
        },
    )
    db.commit()
    db.expire(card)
    return _serialize_mcp_card(db, _ensure_mcp_access(db, card.id, current_user))


@router.patch("/mcp-cards/{card_id}/vaccinations/{vaccine_id}")
def update_vaccination(
    card_id: int,
    vaccine_id: int,
    payload: VaccinationUpdate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    card = _ensure_mcp_access(db, card_id, current_user)
    vax = (
        db.query(VaccinationRecord)
        .filter(VaccinationRecord.id == vaccine_id, VaccinationRecord.mcp_card_id == card.id)
        .first()
    )
    if not vax:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vaccination record not found.")

    vax.status = payload.status
    vax.given_date = payload.given_date or (date.today() if payload.status == "given" else None)
    vax.batch_number = payload.batch_number.strip()
    vax.notes = payload.notes.strip()
    vax.recorded_by_user_id = current_user.id

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=card.child_id,
        action="vaccination_updated",
        entity_type="mcp_card",
        entity_id=card.id,
        details={"vaccine": vax.vaccine_name, "status": vax.status},
    )
    db.commit()
    db.expire(card)
    return _serialize_mcp_card(db, _ensure_mcp_access(db, card.id, current_user))


@router.post("/mcp-cards/{card_id}/vaccinations", status_code=status.HTTP_201_CREATED)
def add_custom_vaccination(
    card_id: int,
    payload: VaccinationCreate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    card = _ensure_mcp_access(db, card_id, current_user)
    vax = VaccinationRecord(
        mcp_card_id=card.id,
        beneficiary_type=payload.beneficiary_type,
        vaccine_code=payload.vaccine_code.strip().upper(),
        vaccine_name=payload.vaccine_name.strip(),
        protects_against=payload.protects_against.strip(),
        age_milestone=payload.age_milestone.strip(),
        is_major=payload.is_major,
        due_date=payload.due_date,
        given_date=payload.given_date or (date.today() if payload.status == "given" else None),
        status=payload.status,
        batch_number=payload.batch_number.strip(),
        notes=payload.notes.strip(),
        recorded_by_user_id=current_user.id,
    )
    db.add(vax)
    db.commit()
    db.expire(card)
    return _serialize_mcp_card(db, _ensure_mcp_access(db, card.id, current_user))


@router.get("/donations/summary")
def get_anonymous_donations_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Returns aggregate donation totals and count without exposing any donor identities."""
    total_amount = db.query(func.coalesce(func.sum(AnonymousDonation.amount_inr), 0.0)).scalar() or 0.0
    count = db.query(func.count(AnonymousDonation.id)).scalar() or 0
    rows = (
        db.query(
            AnonymousDonation.purpose,
            func.count(AnonymousDonation.id),
            func.coalesce(func.sum(AnonymousDonation.amount_inr), 0.0),
        )
        .group_by(AnonymousDonation.purpose)
        .all()
    )
    return {
        "total_amount_inr": round(float(total_amount), 2),
        "donation_count": int(count),
        "payment_method": "UPI",
        "upi_handle": "9531620677@upi",
        "privacy_notice": "Donor name, contact details, and UPI ID are collected privately and are never revealed publicly.",
        "by_purpose": [
            {"purpose": purpose, "count": int(cnt), "amount_inr": round(float(amt), 2)}
            for purpose, cnt, amt in rows
        ],
    }


@router.post("/donations", status_code=status.HTTP_201_CREATED)
def record_anonymous_donation(
    payload: AnonymousDonationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Stores donor name, contact, and UPI reference privately while returning only anonymous aggregate totals."""
    donation = AnonymousDonation(
        donor_name=payload.donor_name.strip(),
        donor_contact=payload.donor_contact.strip(),
        payment_method=payload.payment_method,
        upi_reference=payload.upi_reference.strip(),
        amount_inr=round(float(payload.amount_inr), 2),
        purpose=payload.purpose.strip(),
    )
    db.add(donation)
    db.commit()
    return get_anonymous_donations_summary(current_user=current_user, db=db)
