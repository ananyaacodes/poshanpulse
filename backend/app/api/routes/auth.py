from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.core.security import create_access_token, hash_password, verify_password
from app.database.session import get_db
from app.models.models import Centre, Institution, Role, User
from app.schemas.schemas import LoginRequest, LoginResponse, UserCreateRequest, UserSummary
from app.services.alert_service import log_activity

router = APIRouter(prefix="/api/auth", tags=["Authentication & Users"])

DEMO_ACCOUNTS = [
    {
        "role": "administrator",
        "role_display": "Administrator",
        "email": "admin@poshanpulse.in",
        "password": "Admin@Pulse2026",
        "full_name": "Subhashree Mohanty",
        "scope": "All Centres & Institutions (Khordha & Cuttack)",
    },
    {
        "role": "anganwadi_worker",
        "role_display": "Anganwadi Worker",
        "email": "ananya.aww@poshanpulse.in",
        "password": "Worker@Pulse2026",
        "full_name": "Ananya Pradhan",
        "scope": "Balipatna Anganwadi Centre-04 (0–6 yrs)",
    },
    {
        "role": "school_staff",
        "role_display": "School Staff",
        "email": "rakesh.school@poshanpulse.in",
        "password": "School@Pulse2026",
        "full_name": "Rakesh Kumar Nayak",
        "scope": "Jatni Govt. Upper Primary School (6–14 yrs)",
    },
    {
        "role": "healthcare_professional",
        "role_display": "Healthcare Professional",
        "email": "dr.meera@poshanpulse.in",
        "password": "Health@Pulse2026",
        "full_name": "Dr. Meera Das (MO / RBSK)",
        "scope": "Clinical Review & Anemia Screening Across Centres",
    },
]


def _serialize_user(user: User) -> UserSummary:
    return UserSummary(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.name,
        role_display_name=user.role.display_name,
        institution_id=user.institution_id,
        institution_name=user.institution.name if user.institution else None,
        centre_id=user.centre_id,
        centre_name=user.centre.name if user.centre else None,
        preferred_language=user.preferred_language,
        permissions=user.role.permissions or [],
    )


@router.get("/demo-accounts")
def list_demo_accounts():
    """Return fictional demo credentials for hackathon evaluation."""
    return {"accounts": DEMO_ACCOUNTS}


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .options(joinedload(User.role), joinedload(User.centre), joinedload(User.institution))
        .filter(User.email == payload.email.strip().lower(), User.is_active.is_(True))
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(
        subject=str(user.id),
        extra_claims={"role": user.role.name, "email": user.email},
    )
    log_activity(
        db,
        actor_user_id=user.id,
        child_id=None,
        action="USER_LOGIN",
        entity_type="user",
        entity_id=user.id,
        details={"role": user.role.name},
    )
    db.commit()
    return LoginResponse(access_token=token, user=_serialize_user(user))


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=None,
        action="USER_LOGOUT",
        entity_type="user",
        entity_id=current_user.id,
        details={},
    )
    db.commit()
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.get("/users")
def list_users(
    current_user: User = Depends(require_roles("administrator", "healthcare_professional")),
    db: Session = Depends(get_db),
):
    users = (
        db.query(User)
        .options(joinedload(User.role), joinedload(User.centre), joinedload(User.institution))
        .order_by(User.id.asc())
        .all()
    )
    return {"users": [_serialize_user(u) for u in users]}


@router.post("/users", response_model=UserSummary, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreateRequest,
    current_user: User = Depends(require_roles("administrator")),
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A user with this email already exists.")

    role = db.query(Role).filter(Role.name == payload.role_name).first()
    if not role:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role specified.")

    if payload.centre_id is not None and not db.query(Centre).filter(Centre.id == payload.centre_id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid centre_id.")
    if payload.institution_id is not None and not db.query(Institution).filter(Institution.id == payload.institution_id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid institution_id.")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role_id=role.id,
        institution_id=payload.institution_id,
        centre_id=payload.centre_id,
        phone=payload.phone,
        is_active=True,
    )
    db.add(user)
    db.flush()
    log_activity(
        db,
        actor_user_id=current_user.id,
        child_id=None,
        action="USER_CREATED",
        entity_type="user",
        entity_id=user.id,
        details={"role": role.name},
    )
    db.commit()
    db.refresh(user)
    user = (
        db.query(User)
        .options(joinedload(User.role), joinedload(User.centre), joinedload(User.institution))
        .filter(User.id == user.id)
        .first()
    )
    return _serialize_user(user)
