from __future__ import annotations

import hashlib
import uuid
from datetime import timedelta
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import ensure_child_access, get_current_user, require_roles
from app.database.session import get_db
from app.models.models import (
    AnemiaScreening,
    Child,
    GrowthAssessment,
    GrowthMeasurement,
    MCPCardRecord,
    MCPDocument,
    MCPHealthCheckup,
    MCPVaccination,
    NutritionAssessment,
    User,
)
from app.schemas.schemas import (
    MCPCardUpdate,
    MCPHealthCheckupCreate,
    MCPVaccinationCreate,
    MCPVaccinationUpdate,
)
from app.services.alert_service import log_activity

router = APIRouter(prefix="/api/mcp", tags=["Digital MCP Card"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads" / "mcp_cards"
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png"}


def _ensure_upload_dir() -> Path:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    return UPLOAD_DIR


def _is_valid_image_magic(data: bytes, ext: str) -> bool:
    if ext in (".jpg", ".jpeg"):
        return len(data) >= 3 and data[:3] == b"\xff\xd8\xff"
    if ext == ".png":
        return len(data) >= 8 and data[:8] == b"\x89PNG\r\n\x1a\n"
    return False


def _get_or_create_mcp_card(db: Session, child: Child, actor_id: int | None = None) -> MCPCardRecord:
    card = db.query(MCPCardRecord).filter(MCPCardRecord.child_id == child.id).first()
    if card:
        return card

    mother_name = (
        child.guardian.full_name
        if child.guardian and child.guardian.relationship_to_child.lower() == "mother"
        else f"Mother of {child.full_name}"
    )
    card_number = f"MCP-{child.child_uid.replace('PP-', '')}"
    card = MCPCardRecord(
        child_id=child.id,
        mcp_card_number=card_number,
        mother_name=mother_name,
        mother_phone=child.guardian.phone if child.guardian else "",
        place_of_birth=f"{child.village} PHC / CHC, {child.district}",
        created_by_user_id=actor_id,
        updated_by_user_id=actor_id,
    )
    db.add(card)
    db.flush()

    # Seed baseline Indian UIP immunization milestones for a newly initialized card
    dob = child.date_of_birth
    baseline_vaccines = [
        ("BCG", "At Birth", dob, "completed"),
        ("OPV-0", "At Birth", dob, "completed"),
        ("Hepatitis B (Birth)", "At Birth", dob, "completed"),
        ("Pentavalent-1 & OPV-1", "6 Weeks", dob + timedelta(weeks=6), "completed" if (dob + timedelta(weeks=6)) <= child.registration_date else "due"),
        ("MR-1 (Measles-Rubella)", "9 Months", dob + timedelta(days=275), "due"),
    ]
    for v_name, dose_lbl, due_dt, v_status in baseline_vaccines:
        db.add(
            MCPVaccination(
                mcp_card_id=card.id,
                child_id=child.id,
                vaccine_name=v_name,
                dose_label=dose_lbl,
                due_date=due_dt,
                administered_date=due_dt if v_status == "completed" else None,
                status=v_status,
                administered_by=child.centre.name if child.centre else "Anganwadi / ANM",
            )
        )
    db.commit()
    db.refresh(card)
    return card


def _serialize_mcp_card(db: Session, child: Child, card: MCPCardRecord) -> dict[str, Any]:
    vaccinations = (
        db.query(MCPVaccination)
        .filter(MCPVaccination.mcp_card_id == card.id)
        .order_by(MCPVaccination.due_date.asc().nulls_last(), MCPVaccination.id.asc())
        .all()
    )
    checkups = (
        db.query(MCPHealthCheckup)
        .filter(MCPHealthCheckup.mcp_card_id == card.id)
        .order_by(MCPHealthCheckup.checkup_date.desc(), MCPHealthCheckup.id.desc())
        .all()
    )
    documents = (
        db.query(MCPDocument)
        .filter(MCPDocument.mcp_card_id == card.id)
        .order_by(MCPDocument.uploaded_at.desc())
        .all()
    )
    latest_meas = (
        db.query(GrowthMeasurement)
        .filter(GrowthMeasurement.child_id == child.id)
        .order_by(GrowthMeasurement.measurement_date.desc(), GrowthMeasurement.id.desc())
        .first()
    )
    latest_growth = (
        db.query(GrowthAssessment).filter(GrowthAssessment.measurement_id == latest_meas.id).first()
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

    return {
        "id": card.id,
        "child_id": child.id,
        "child_uid": child.child_uid,
        "child_name": child.full_name,
        "date_of_birth": child.date_of_birth.isoformat(),
        "gender": child.gender,
        "centre_name": child.centre.name if child.centre else "",
        "centre_code": child.centre.code if child.centre else "",
        "village": child.village,
        "district": child.district,
        "mcp_card_number": card.mcp_card_number,
        "mother_name": card.mother_name,
        "mother_age_years": card.mother_age_years,
        "mother_blood_group": card.mother_blood_group,
        "mother_phone": card.mother_phone,
        "antenatal_visits_count": card.antenatal_visits_count,
        "tt_immunization_status": card.tt_immunization_status,
        "maternal_hb_g_dl": card.maternal_hb_g_dl,
        "ifa_tablets_received": card.ifa_tablets_received,
        "maternal_risk_notes": card.maternal_risk_notes,
        "birth_weight_kg": card.birth_weight_kg,
        "birth_length_cm": card.birth_length_cm,
        "gestational_age_weeks": card.gestational_age_weeks,
        "delivery_type": card.delivery_type,
        "place_of_birth": card.place_of_birth,
        "cry_at_birth": card.cry_at_birth,
        "early_breastfeeding_initiated": card.early_breastfeeding_initiated,
        "counselling_notes": card.counselling_notes,
        "created_at": card.created_at.isoformat(),
        "updated_at": card.updated_at.isoformat(),
        "connected_summary": {
            "latest_measurement_date": latest_meas.measurement_date.isoformat() if latest_meas else None,
            "latest_height_cm": latest_meas.height_cm if latest_meas else None,
            "latest_weight_kg": latest_meas.weight_kg if latest_meas else None,
            "latest_growth_status": latest_growth.overall_status if latest_growth else "not_assessed",
            "latest_waz": latest_growth.waz if latest_growth else None,
            "latest_haz": latest_growth.haz if latest_growth else None,
            "latest_nutrition_risk": latest_nut.risk_level if latest_nut else "pending",
            "latest_anemia_status": latest_anemia.screening_status if latest_anemia else "not_screened",
            "latest_hb_g_dl": latest_anemia.altitude_adjusted_hb_g_dl if latest_anemia else None,
        },
        "vaccinations": [
            {
                "id": v.id,
                "vaccine_name": v.vaccine_name,
                "dose_label": v.dose_label,
                "due_date": v.due_date.isoformat() if v.due_date else None,
                "administered_date": v.administered_date.isoformat() if v.administered_date else None,
                "status": v.status,
                "batch_number": v.batch_number,
                "administered_by": v.administered_by,
                "notes": v.notes,
                "updated_at": v.updated_at.isoformat(),
            }
            for v in vaccinations
        ],
        "checkups": [
            {
                "id": c.id,
                "checkup_date": c.checkup_date.isoformat(),
                "visit_type": c.visit_type,
                "temperature_c": c.temperature_c,
                "findings": c.findings,
                "counselling_given": c.counselling_given,
                "vitamin_a_given": c.vitamin_a_given,
                "deworming_given": c.deworming_given,
                "recorded_by_name": c.recorded_by_name,
                "created_at": c.created_at.isoformat(),
            }
            for c in checkups
        ],
        "documents": [
            {
                "id": d.id,
                "original_filename": d.original_filename,
                "content_type": d.content_type,
                "file_size_bytes": d.file_size_bytes,
                "caption": d.caption,
                "uploaded_at": d.uploaded_at.isoformat(),
                "file_url": f"/api/mcp/children/{child.id}/documents/{d.id}/file",
            }
            for d in documents
        ],
    }


@router.get("/children/{child_id}")
def get_child_mcp_card(
    child_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)
    return _serialize_mcp_card(db, child, card)


@router.put("/children/{child_id}")
def update_child_mcp_card(
    child_id: int,
    payload: MCPCardUpdate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)

    if payload.mcp_card_number and payload.mcp_card_number != card.mcp_card_number:
        duplicate = (
            db.query(MCPCardRecord)
            .filter(MCPCardRecord.mcp_card_number == payload.mcp_card_number, MCPCardRecord.id != card.id)
            .first()
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"MCP Card Number '{payload.mcp_card_number}' is already assigned to another child.",
            )
        card.mcp_card_number = payload.mcp_card_number.strip()

    for field in (
        "mother_name",
        "mother_age_years",
        "mother_blood_group",
        "mother_phone",
        "antenatal_visits_count",
        "tt_immunization_status",
        "maternal_hb_g_dl",
        "ifa_tablets_received",
        "maternal_risk_notes",
        "birth_weight_kg",
        "birth_length_cm",
        "gestational_age_weeks",
        "delivery_type",
        "place_of_birth",
        "cry_at_birth",
        "early_breastfeeding_initiated",
        "counselling_notes",
    ):
        setattr(card, field, getattr(payload, field))

    card.updated_by_user_id = current_user.id
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_card_updated",
        entity_type="mcp_card",
        entity_id=card.id,
        details={"mcp_card_number": card.mcp_card_number},
    )
    db.commit()
    db.refresh(card)
    return _serialize_mcp_card(db, child, card)


@router.post("/children/{child_id}/vaccinations", status_code=status.HTTP_201_CREATED)
def add_mcp_vaccination(
    child_id: int,
    payload: MCPVaccinationCreate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)

    vacc = MCPVaccination(
        mcp_card_id=card.id,
        child_id=child.id,
        vaccine_name=payload.vaccine_name.strip(),
        dose_label=payload.dose_label.strip(),
        due_date=payload.due_date,
        administered_date=payload.administered_date,
        status=payload.status,
        batch_number=payload.batch_number.strip(),
        administered_by=payload.administered_by.strip() or current_user.full_name,
        notes=payload.notes.strip(),
    )
    db.add(vacc)
    db.flush()
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_vaccination_recorded",
        entity_type="mcp_vaccination",
        entity_id=vacc.id,
        details={"vaccine": vacc.vaccine_name, "status": vacc.status},
    )
    db.commit()
    return _serialize_mcp_card(db, child, card)


@router.put("/children/{child_id}/vaccinations/{vacc_id}")
def update_mcp_vaccination(
    child_id: int,
    vacc_id: int,
    payload: MCPVaccinationUpdate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)
    vacc = (
        db.query(MCPVaccination)
        .filter(MCPVaccination.id == vacc_id, MCPVaccination.mcp_card_id == card.id)
        .first()
    )
    if not vacc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vaccination record not found.")

    if payload.administered_date is not None:
        vacc.administered_date = payload.administered_date
    if payload.status is not None:
        vacc.status = payload.status
    if payload.batch_number is not None:
        vacc.batch_number = payload.batch_number.strip()
    if payload.administered_by is not None:
        vacc.administered_by = payload.administered_by.strip()
    if payload.notes is not None:
        vacc.notes = payload.notes.strip()

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_vaccination_updated",
        entity_type="mcp_vaccination",
        entity_id=vacc.id,
        details={"vaccine": vacc.vaccine_name, "status": vacc.status},
    )
    db.commit()
    return _serialize_mcp_card(db, child, card)


@router.post("/children/{child_id}/checkups", status_code=status.HTTP_201_CREATED)
def add_mcp_checkup(
    child_id: int,
    payload: MCPHealthCheckupCreate,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)

    checkup = MCPHealthCheckup(
        mcp_card_id=card.id,
        child_id=child.id,
        checkup_date=payload.checkup_date,
        visit_type=payload.visit_type,
        temperature_c=payload.temperature_c,
        findings=payload.findings.strip(),
        counselling_given=payload.counselling_given.strip(),
        vitamin_a_given=payload.vitamin_a_given,
        deworming_given=payload.deworming_given,
        recorded_by_name=current_user.full_name,
    )
    db.add(checkup)
    db.flush()
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_checkup_recorded",
        entity_type="mcp_checkup",
        entity_id=checkup.id,
        details={"visit_type": checkup.visit_type},
    )
    db.commit()
    return _serialize_mcp_card(db, child, card)


@router.post("/children/{child_id}/documents", status_code=status.HTTP_201_CREATED)
async def upload_mcp_document(
    child_id: int,
    file: UploadFile = File(...),
    caption: str = Form(default="Uploaded MCP Card Image"),
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)

    orig_name = Path(file.filename or "mcp_card.jpg").name
    ext = Path(orig_name).suffix.lower()
    content_type = (file.content_type or "").lower()

    if ext not in ALLOWED_EXTENSIONS or content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, JPEG, and PNG image files are allowed for MCP Card upload.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded image exceeds the 5 MB size limit.",
        )
    if not _is_valid_image_magic(raw_bytes, ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File contents do not match a valid JPG or PNG image signature.",
        )

    upload_dir = _ensure_upload_dir()
    stored_name = f"mcp_{child.id}_{uuid.uuid4().hex}{ext}"
    dest_path = upload_dir / stored_name
    dest_path.write_bytes(raw_bytes)

    checksum = hashlib.sha256(raw_bytes).hexdigest()
    doc = MCPDocument(
        mcp_card_id=card.id,
        child_id=child.id,
        original_filename=orig_name[:255],
        stored_filename=stored_name,
        content_type="image/png" if ext == ".png" else "image/jpeg",
        file_size_bytes=len(raw_bytes),
        sha256_checksum=checksum,
        caption=(caption or "Uploaded MCP Card Image").strip()[:200],
        uploaded_by_user_id=current_user.id,
    )
    db.add(doc)
    db.flush()
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_document_uploaded",
        entity_type="mcp_document",
        entity_id=doc.id,
        details={"filename": orig_name, "bytes": len(raw_bytes)},
    )
    db.commit()
    return _serialize_mcp_card(db, child, card)


@router.get("/children/{child_id}/documents/{doc_id}/file")
def download_mcp_document(
    child_id: int,
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    doc = (
        db.query(MCPDocument)
        .filter(MCPDocument.id == doc_id, MCPDocument.child_id == child.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MCP document not found.")

    file_path = UPLOAD_DIR / doc.stored_filename
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored document file missing.")

    return FileResponse(
        path=file_path,
        media_type=doc.content_type,
        filename=doc.original_filename,
    )


@router.delete("/children/{child_id}/documents/{doc_id}")
def delete_mcp_document(
    child_id: int,
    doc_id: int,
    current_user: User = Depends(
        require_roles("administrator", "anganwadi_worker", "healthcare_professional")
    ),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, child_id, current_user)
    card = _get_or_create_mcp_card(db, child, actor_id=current_user.id)
    doc = (
        db.query(MCPDocument)
        .filter(MCPDocument.id == doc_id, MCPDocument.mcp_card_id == card.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="MCP document not found.")

    file_path = UPLOAD_DIR / doc.stored_filename
    if file_path.exists():
        file_path.unlink(missing_ok=True)

    db.delete(doc)
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="mcp_document_deleted",
        entity_type="mcp_document",
        entity_id=doc_id,
        details={"filename": doc.original_filename},
    )
    db.commit()
    return _serialize_mcp_card(db, child, card)
