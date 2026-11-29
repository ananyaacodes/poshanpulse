from __future__ import annotations

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import ensure_child_access, get_current_user, require_roles
from app.api.routes.children import register_child
from app.api.routes.follow_ups_sync_helper import apply_followup_sync
from app.api.routes.growth import record_growth_measurement
from app.database.session import get_db
from app.models.models import SyncQueueRecord, User
from app.schemas.schemas import ChildCreateRequest, GrowthMeasurementCreate, SyncBatchRequest

router = APIRouter(prefix="/api/sync", tags=["Offline Synchronization"])


@router.post("/batch")
def process_sync_batch(
    payload: SyncBatchRequest,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    results = []
    for mut in payload.mutations:
        existing_sync = (
            db.query(SyncQueueRecord)
            .filter(SyncQueueRecord.client_mutation_id == mut.client_mutation_id)
            .first()
        )
        if existing_sync:
            results.append({
                "client_mutation_id": mut.client_mutation_id,
                "status": "synced",
                "server_entity_id": existing_sync.server_entity_id,
                "message": "Already synchronized (duplicate mutation prevented).",
            })
            continue

        try:
            server_id: int | None = None
            status_str = "synced"
            note = "Synchronized successfully."

            if mut.entity_type == "child":
                req = ChildCreateRequest(**{**mut.payload, "client_temp_id": mut.client_mutation_id})
                res = register_child(payload=req, current_user=current_user, db=db)
                server_id = res["id"]

            elif mut.entity_type == "growth_measurement":
                req = GrowthMeasurementCreate(**{**mut.payload, "client_temp_id": mut.client_mutation_id})
                res = record_growth_measurement(payload=req, current_user=current_user, db=db)
                server_id = res.get("measurement", {}).get("id") or res.get("measurement_id")

            elif mut.entity_type == "follow_up_update":
                outcome = apply_followup_sync(
                    db=db,
                    current_user=current_user,
                    payload=mut.payload,
                    client_updated_at=mut.client_updated_at,
                )
                server_id = outcome["id"]
                status_str = outcome["status"]
                note = outcome["message"]

            sync_log = SyncQueueRecord(
                client_mutation_id=mut.client_mutation_id,
                user_id=current_user.id,
                entity_type=mut.entity_type,
                payload=mut.payload,
                client_updated_at=mut.client_updated_at,
                status=status_str,
                server_entity_id=server_id,
                resolution_note=note,
            )
            db.add(sync_log)
            db.commit()
            results.append({
                "client_mutation_id": mut.client_mutation_id,
                "status": status_str,
                "server_entity_id": server_id,
                "message": note,
            })
        except HTTPException as exc:
            db.rollback()
            status_val = "conflict" if exc.status_code == 409 else "failed"
            results.append({
                "client_mutation_id": mut.client_mutation_id,
                "status": status_val,
                "server_entity_id": None,
                "message": str(exc.detail),
            })
        except Exception as exc:
            db.rollback()
            results.append({
                "client_mutation_id": mut.client_mutation_id,
                "status": "failed",
                "server_entity_id": None,
                "message": str(exc),
            })

    return {"results": results}


@router.get("/status")
def get_sync_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SyncQueueRecord)
        .filter(SyncQueueRecord.user_id == current_user.id)
        .order_by(SyncQueueRecord.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "recent_syncs": [
            {
                "client_mutation_id": r.client_mutation_id,
                "entity_type": r.entity_type,
                "status": r.status,
                "server_entity_id": r.server_entity_id,
                "resolution_note": r.resolution_note,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }
