from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Query, Session, joinedload

from app.core.security import decode_access_token
from app.database.session import get_db
from app.models.models import Child, User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials required.",
        )
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc

    user = (
        db.query(User)
        .options(joinedload(User.role), joinedload(User.centre), joinedload(User.institution))
        .filter(User.id == user_id, User.is_active.is_(True))
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive.",
        )
    return user


def require_roles(*allowed_roles: str):
    """Dependency enforcing backend role-based access control."""
    def _checker(current_user: User = Depends(get_current_user)) -> User:
        role_name = current_user.role.name if current_user.role else ""
        if role_name not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{role_name}' is not authorized for this action. Required: {', '.join(allowed_roles)}.",
            )
        return current_user

    return _checker


def scope_children_query(query: Query, current_user: User) -> Query:
    """Restrict child records to the centres/institutions authorized for the current user."""
    role_name = current_user.role.name if current_user.role else ""
    if role_name in ("administrator", "healthcare_professional"):
        return query
    if current_user.centre_id is not None:
        return query.filter(Child.centre_id == current_user.centre_id)
    if current_user.institution_id is not None:
        return query.filter(Child.institution_id == current_user.institution_id)
    return query


def ensure_child_access(db: Session, child_id: int, current_user: User) -> Child:
    child = (
        scope_children_query(
            db.query(Child).options(joinedload(Child.centre), joinedload(Child.guardian), joinedload(Child.institution)),
            current_user,
        )
        .filter(Child.id == child_id)
        .first()
    )
    if not child:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Child record not found or access denied.")
    return child
