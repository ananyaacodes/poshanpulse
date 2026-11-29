from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.models import ActivityLog, Alert, Child, Notification


def log_activity(
    db: Session,
    *,
    actor_user_id: int | None,
    child_id: int | None,
    action: str,
    entity_type: str,
    entity_id: int | None,
    details: dict | None = None,
) -> ActivityLog:
    entry = ActivityLog(
        actor_user_id=actor_user_id,
        child_id=child_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details or {},
    )
    db.add(entry)
    return entry


def create_alert_if_needed(
    db: Session,
    *,
    child: Child,
    category: str,
    priority: str,
    title: str,
    reason: str,
    rule_reference: str,
    recommended_action: str,
    source_type: str,
    source_id: int,
    assigned_to_user_id: int | None = None,
) -> Alert:
    """Create a rule-driven alert and simulated notification if no identical open alert exists."""
    existing = (
        db.query(Alert)
        .filter(
            Alert.child_id == child.id,
            Alert.category == category,
            Alert.status.in_(["open", "acknowledged", "in_progress"]),
        )
        .first()
    )
    if existing:
        existing.priority = "high" if (existing.priority == "high" or priority == "high") else priority
        existing.reason = reason
        existing.recommended_action = recommended_action
        existing.source_type = source_type
        existing.source_id = source_id
        return existing

    alert = Alert(
        child_id=child.id,
        category=category,
        priority=priority,
        title=title,
        reason=reason,
        rule_reference=rule_reference,
        recommended_action=recommended_action,
        status="open",
        assigned_to_user_id=assigned_to_user_id,
        source_type=source_type,
        source_id=source_id,
    )
    db.add(alert)
    db.flush()

    if priority in ("high", "medium"):
        child.monitoring_status = "attention_needed"

    notif = Notification(
        user_id=assigned_to_user_id,
        child_id=child.id,
        title=f"[{priority.upper()}] {title}",
        message=f"{child.child_uid} ({child.full_name}): {reason} [Simulated in-app/SMS notification]",
        notification_type="in_app",
        is_simulated=True,
        is_read=False,
    )
    db.add(notif)
    return alert
