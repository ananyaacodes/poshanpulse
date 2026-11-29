from __future__ import annotations

from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import ensure_child_access
from app.api.routes.alerts_followups import update_follow_up
from app.models.models import FollowUp, User
from app.schemas.schemas import FollowUpUpdate


def apply_followup_sync(
    *,
    db: Session,
    current_user: User,
    payload: dict,
    client_updated_at: datetime | None,
) -> dict:
    follow_up_id = int(payload["follow_up_id"])
    fu = db.query(FollowUp).filter(FollowUp.id == follow_up_id).first()
    if not fu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up record not found on server.")

    ensure_child_access(db, fu.child_id, current_user)

    if client_updated_at and fu.updated_at:
        srv_ts = fu.updated_at.replace(tzinfo=timezone.utc) if fu.updated_at.tzinfo is None else fu.updated_at
        cli_ts = client_updated_at.replace(tzinfo=timezone.utc) if client_updated_at.tzinfo is None else client_updated_at
        if cli_ts < srv_ts:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Conflict: Server follow-up #{fu.id} was updated more recently ({srv_ts.isoformat()}) "
                    f"than offline edit ({cli_ts.isoformat()}). Preserved newer server record."
                ),
            )

    req = FollowUpUpdate(
        status=payload.get("status"),
        notes=payload.get("notes"),
        outcome=payload.get("outcome"),
    )
    res = update_follow_up(follow_up_id=follow_up_id, payload=req, current_user=current_user, db=db)
    return {"id": res["id"], "status": "synced", "message": "Follow-up synchronized."}
