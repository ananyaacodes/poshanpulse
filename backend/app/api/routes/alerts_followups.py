from __future__ import annotations

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, require_roles, scope_children_query
from app.database.session import get_db
from app.models.models import Alert, Child, FollowUp, Notification, User
from app.schemas.schemas import AlertCreate, AlertUpdate, FollowUpCreate, FollowUpUpdate
from app.services.alert_service import create_alert_if_needed, log_activity

router = APIRouter(prefix="/api", tags=["Alerts, Follow-ups & Notifications"])


@router.get("/workers")
def list_assignable_workers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    users = (
        db.query(User)
        .options(joinedload(User.role), joinedload(User.centre))
        .filter(User.is_active.is_(True))
        .order_by(User.id.asc())
        .all()
    )
    return {
        "workers": [
            {
                "id": u.id,
                "full_name": u.full_name,
                "role": u.role.name if u.role else "",
                "role_display_name": u.role.display_name if u.role else "",
                "centre_name": u.centre.name if u.centre else "All Centres",
            }
            for u in users
        ]
    }


@router.get("/alerts")
def list_alerts(
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = None,
    category: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child_ids = [c.id for c in scope_children_query(db.query(Child), current_user).all()]
    query = (
        db.query(Alert)
        .options(joinedload(Alert.child).joinedload(Child.centre), joinedload(Alert.assigned_to))
        .filter(Alert.child_id.in_(child_ids) if child_ids else False)
    )
    if status_filter:
        query = query.filter(Alert.status == status_filter)
    if priority:
        query = query.filter(Alert.priority == priority)
    if category:
        query = query.filter(Alert.category == category)

    alerts = query.order_by(Alert.created_at.desc(), Alert.id.desc()).all()
    return {
        "items": [
            {
                "id": a.id,
                "child_id": a.child_id,
                "child_uid": a.child.child_uid,
                "child_name": a.child.full_name,
                "centre_name": a.child.centre.name if a.child.centre else "",
                "category": a.category,
                "priority": a.priority,
                "title": a.title,
                "reason": a.reason,
                "rule_reference": a.rule_reference,
                "recommended_action": a.recommended_action,
                "status": a.status,
                "assigned_to_user_id": a.assigned_to_user_id,
                "assigned_to_name": a.assigned_to.full_name if a.assigned_to else "Unassigned",
                "created_at": a.created_at.isoformat(),
                "updated_at": a.updated_at.isoformat(),
            }
            for a in alerts
        ]
    }


@router.post("/alerts", status_code=status.HTTP_201_CREATED)
def create_alert(
    payload: AlertCreate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, payload.child_id, current_user)
    alert = create_alert_if_needed(
        db,
        child=child,
        category=payload.category,
        priority=payload.priority,
        title=payload.title,
        reason=payload.reason,
        rule_reference=payload.rule_reference,
        recommended_action=payload.recommended_action,
        source_type="manual",
        source_id=0,
        assigned_to_user_id=payload.assigned_to_user_id or current_user.id,
    )
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="ALERT_CREATED",
        entity_type="alert",
        entity_id=alert.id,
        details={"priority": payload.priority, "category": payload.category},
    )
    db.commit()
    return {"id": alert.id, "status": alert.status, "priority": alert.priority}


@router.put("/alerts/{alert_id}")
def update_alert(
    alert_id: int,
    payload: AlertUpdate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    ensure_child_access(db, alert.child_id, current_user)

    if payload.status is not None:
        alert.status = payload.status
    if payload.priority is not None:
        alert.priority = payload.priority
    if payload.assigned_to_user_id is not None:
        alert.assigned_to_user_id = payload.assigned_to_user_id
    alert.updated_at = datetime.now(timezone.utc)

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=alert.child_id,
        action="ALERT_UPDATED",
        entity_type="alert",
        entity_id=alert.id,
        details={"status": alert.status},
    )
    db.commit()
    return {"id": alert.id, "status": alert.status, "priority": alert.priority}


@router.get("/follow-ups")
def list_follow_ups(
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    child_ids = [c.id for c in scope_children_query(db.query(Child), current_user).all()]
    query = (
        db.query(FollowUp)
        .options(joinedload(FollowUp.child).joinedload(Child.centre), joinedload(FollowUp.assigned_to), joinedload(FollowUp.alert))
        .filter(FollowUp.child_id.in_(child_ids) if child_ids else False)
    )
    if status_filter:
        query = query.filter(FollowUp.status == status_filter)
    if priority:
        query = query.filter(FollowUp.priority == priority)

    follow_ups = query.order_by(FollowUp.scheduled_date.asc(), FollowUp.id.desc()).all()
    today = date.today()
    return {
        "items": [
            {
                "id": f.id,
                "child_id": f.child_id,
                "child_uid": f.child.child_uid,
                "child_name": f.child.full_name,
                "centre_name": f.child.centre.name if f.child.centre else "",
                "alert_id": f.alert_id,
                "alert_title": f.alert.title if f.alert else None,
                "assigned_to_user_id": f.assigned_to_user_id,
                "assigned_to_name": f.assigned_to.full_name if f.assigned_to else "Unassigned",
                "scheduled_date": f.scheduled_date.isoformat(),
                "is_overdue": bool(f.scheduled_date < today and f.status not in ("completed", "referred")),
                "status": f.status,
                "priority": f.priority,
                "action_plan": f.action_plan,
                "notes": f.notes,
                "outcome": f.outcome,
                "history": f.history,
                "completed_at": f.completed_at.isoformat() if f.completed_at else None,
                "updated_at": f.updated_at.isoformat(),
            }
            for f in follow_ups
        ]
    }


@router.post("/follow-ups", status_code=status.HTTP_201_CREATED)
def create_follow_up(
    payload: FollowUpCreate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    child = ensure_child_access(db, payload.child_id, current_user)
    assignee_id = payload.assigned_to_user_id or current_user.id

    history = [
        {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "actor": current_user.full_name,
            "event": f"Follow-up scheduled for {payload.scheduled_date.isoformat()}",
            "status": "scheduled",
        }
    ]
    fu = FollowUp(
        child_id=child.id,
        alert_id=payload.alert_id,
        assigned_to_user_id=assignee_id,
        scheduled_date=payload.scheduled_date,
        status="scheduled",
        priority=payload.priority,
        action_plan=payload.action_plan.strip(),
        notes=payload.notes.strip(),
        outcome="",
        history=history,
        created_by_user_id=current_user.id,
    )
    db.add(fu)
    db.flush()

    if payload.alert_id:
        alert = db.query(Alert).filter(Alert.id == payload.alert_id, Alert.child_id == child.id).first()
        if alert:
            alert.status = "in_progress"
            alert.assigned_to_user_id = assignee_id

    child.monitoring_status = "under_follow_up"

    notif = Notification(
        user_id=assignee_id,
        child_id=child.id,
        title=f"Follow-up Assigned: {child.child_uid}",
        message=f"Follow-up for {child.full_name} scheduled on {payload.scheduled_date.isoformat()}: {payload.action_plan} [Simulated notification]",
        notification_type="simulated_sms",
        is_simulated=True,
        is_read=False,
    )
    db.add(notif)

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="FOLLOW_UP_CREATED",
        entity_type="follow_up",
        entity_id=fu.id,
        details={"scheduled_date": payload.scheduled_date.isoformat(), "priority": payload.priority},
    )
    db.commit()
    return {
        "id": fu.id,
        "child_id": fu.child_id,
        "status": fu.status,
        "scheduled_date": fu.scheduled_date.isoformat(),
        "priority": fu.priority,
    }


@router.put("/follow-ups/{follow_up_id}")
def update_follow_up(
    follow_up_id: int,
    payload: FollowUpUpdate,
    current_user: User = Depends(require_roles("administrator", "anganwadi_worker", "school_staff", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    fu = db.query(FollowUp).filter(FollowUp.id == follow_up_id).first()
    if not fu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up task not found.")
    child = ensure_child_access(db, fu.child_id, current_user)

    changes: list[str] = []
    if payload.status is not None and payload.status != fu.status:
        fu.status = payload.status
        changes.append(f"Status changed to {payload.status}")
        if payload.status in ("completed", "referred"):
            fu.completed_at = datetime.now(timezone.utc)
            if fu.alert_id:
                alert = db.query(Alert).filter(Alert.id == fu.alert_id).first()
                if alert:
                    alert.status = "resolved"
            # Update child monitoring status if no remaining open alerts
            remaining_open = (
                db.query(Alert)
                .filter(Alert.child_id == child.id, Alert.status.in_(["open", "acknowledged", "in_progress"]))
                .count()
            )
            if remaining_open == 0 and payload.status == "completed":
                child.monitoring_status = "active"
    if payload.assigned_to_user_id is not None:
        fu.assigned_to_user_id = payload.assigned_to_user_id
        changes.append("Reassigned worker")
    if payload.scheduled_date is not None:
        fu.scheduled_date = payload.scheduled_date
        changes.append(f"Rescheduled to {payload.scheduled_date.isoformat()}")
    if payload.notes is not None:
        fu.notes = payload.notes.strip()
        changes.append("Updated follow-up notes")
    if payload.outcome is not None:
        fu.outcome = payload.outcome.strip()
        changes.append("Recorded outcome")

    history = list(fu.history or [])
    history.append({
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "actor": current_user.full_name,
        "event": "; ".join(changes) if changes else "Follow-up updated",
        "status": fu.status,
    })
    fu.history = history
    fu.updated_at = datetime.now(timezone.utc)

    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=child.id,
        action="FOLLOW_UP_UPDATED",
        entity_type="follow_up",
        entity_id=fu.id,
        details={"status": fu.status, "outcome": fu.outcome},
    )
    db.commit()
    return {
        "id": fu.id,
        "status": fu.status,
        "notes": fu.notes,
        "outcome": fu.outcome,
        "history": fu.history,
        "completed_at": fu.completed_at.isoformat() if fu.completed_at else None,
    }


@router.get("/notifications")
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    role_name = current_user.role.name if current_user.role else ""
    query = db.query(Notification)
    if role_name not in ("administrator", "healthcare_professional"):
        query = query.filter((Notification.user_id == current_user.id) | (Notification.user_id.is_(None)))
    notifs = query.order_by(Notification.created_at.desc()).limit(25).all()
    return {
        "unread_count": sum(1 for n in notifs if not n.is_read),
        "items": [
            {
                "id": n.id,
                "child_id": n.child_id,
                "title": n.title,
                "message": n.message,
                "notification_type": n.notification_type,
                "is_simulated": n.is_simulated,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notifs
        ],
    }


@router.put("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    return {"id": notif.id, "is_read": True}
