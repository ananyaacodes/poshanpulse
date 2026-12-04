from datetime import date, datetime, timezone
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    permissions: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)

    users: Mapped[list["User"]] = relationship("User", back_populates="role")


class Institution(Base):
    __tablename__ = "institutions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    institution_type: Mapped[str] = mapped_column(String(50), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False, default="Odisha")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    centres: Mapped[list["Centre"]] = relationship("Centre", back_populates="institution")


class Centre(Base):
    __tablename__ = "centres"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    institution_id: Mapped[int] = mapped_column(ForeignKey("institutions.id"), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    centre_type: Mapped[str] = mapped_column(String(40), nullable=False)  # anganwadi | school
    village: Mapped[str] = mapped_column(String(120), nullable=False)
    block: Mapped[str] = mapped_column(String(120), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    altitude_meters: Mapped[float] = mapped_column(Float, nullable=False, default=45.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    institution: Mapped["Institution"] = relationship("Institution", back_populates="centres")
    children: Mapped[list["Child"]] = relationship("Child", back_populates="centre")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(140), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"), nullable=False, index=True)
    institution_id: Mapped[int | None] = mapped_column(ForeignKey("institutions.id"), nullable=True)
    centre_id: Mapped[int | None] = mapped_column(ForeignKey("centres.id"), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    role: Mapped["Role"] = relationship("Role", back_populates="users")
    institution: Mapped["Institution | None"] = relationship("Institution")
    centre: Mapped["Centre | None"] = relationship("Centre")


class Guardian(Base):
    __tablename__ = "guardians"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(140), nullable=False)
    relationship_to_child: Mapped[str] = mapped_column(String(60), nullable=False, default="Mother")
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    village: Mapped[str] = mapped_column(String(120), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    children: Mapped[list["Child"]] = relationship("Child", back_populates="guardian")


class Child(Base):
    __tablename__ = "children"
    __table_args__ = (
        Index("ix_children_centre_dob", "centre_id", "date_of_birth"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_uid: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    date_of_birth: Mapped[date] = mapped_column(Date, nullable=False)
    gender: Mapped[str] = mapped_column(String(16), nullable=False)  # male | female
    guardian_id: Mapped[int] = mapped_column(ForeignKey("guardians.id"), nullable=False)
    centre_id: Mapped[int] = mapped_column(ForeignKey("centres.id"), nullable=False, index=True)
    institution_id: Mapped[int] = mapped_column(ForeignKey("institutions.id"), nullable=False, index=True)
    village: Mapped[str] = mapped_column(String(120), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    registration_date: Mapped[date] = mapped_column(Date, nullable=False)
    consent_given: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    consent_recorded_by: Mapped[str] = mapped_column(String(140), nullable=False)
    dietary_preference: Mapped[str] = mapped_column(String(40), nullable=False, default="vegetarian")
    food_allergies: Mapped[str] = mapped_column(String(255), nullable=False, default="None reported")
    initial_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    monitoring_status: Mapped[str] = mapped_column(String(40), nullable=False, default="active")
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    guardian: Mapped["Guardian"] = relationship("Guardian", back_populates="children")
    centre: Mapped["Centre"] = relationship("Centre", back_populates="children")
    institution: Mapped["Institution"] = relationship("Institution")
    measurements: Mapped[list["GrowthMeasurement"]] = relationship(
        "GrowthMeasurement", back_populates="child", cascade="all, delete-orphan"
    )
    growth_assessments: Mapped[list["GrowthAssessment"]] = relationship(
        "GrowthAssessment", back_populates="child", cascade="all, delete-orphan"
    )
    nutrition_assessments: Mapped[list["NutritionAssessment"]] = relationship(
        "NutritionAssessment", back_populates="child", cascade="all, delete-orphan"
    )
    anemia_screenings: Mapped[list["AnemiaScreening"]] = relationship(
        "AnemiaScreening", back_populates="child", cascade="all, delete-orphan"
    )
    alerts: Mapped[list["Alert"]] = relationship(
        "Alert", back_populates="child", cascade="all, delete-orphan"
    )
    follow_ups: Mapped[list["FollowUp"]] = relationship(
        "FollowUp", back_populates="child", cascade="all, delete-orphan"
    )
    mcp_card: Mapped["MCPCardRecord | None"] = relationship(
        "MCPCardRecord", back_populates="child", uselist=False, cascade="all, delete-orphan"
    )
    mother_mcp_card: Mapped["MCPCard | None"] = relationship(
        "MCPCard", back_populates="child", uselist=False
    )


class GrowthMeasurement(Base):
    __tablename__ = "growth_measurements"
    __table_args__ = (
        Index("ix_growth_child_date", "child_id", "measurement_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    measurement_date: Mapped[date] = mapped_column(Date, nullable=False)
    age_months: Mapped[float] = mapped_column(Float, nullable=False)
    height_cm: Mapped[float] = mapped_column(Float, nullable=False)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    measurement_method: Mapped[str] = mapped_column(String(40), nullable=False)  # recumbent_length | standing_height
    measurement_context: Mapped[str] = mapped_column(String(60), nullable=False, default="routine_monthly")
    recorded_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    client_temp_id: Mapped[str | None] = mapped_column(String(80), unique=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="measurements")
    recorded_by: Mapped["User | None"] = relationship("User")
    assessment: Mapped["GrowthAssessment | None"] = relationship(
        "GrowthAssessment", back_populates="measurement", uselist=False, cascade="all, delete-orphan"
    )


class GrowthAssessment(Base):
    __tablename__ = "growth_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    measurement_id: Mapped[int] = mapped_column(
        ForeignKey("growth_measurements.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_date: Mapped[date] = mapped_column(Date, nullable=False)
    reference_standard: Mapped[str] = mapped_column(String(160), nullable=False)
    waz: Mapped[float | None] = mapped_column(Float, nullable=True)
    haz: Mapped[float | None] = mapped_column(Float, nullable=True)
    whz: Mapped[float | None] = mapped_column(Float, nullable=True)
    baz: Mapped[float | None] = mapped_column(Float, nullable=True)
    waz_status: Mapped[str] = mapped_column(String(60), nullable=False, default="unavailable")
    haz_status: Mapped[str] = mapped_column(String(60), nullable=False, default="unavailable")
    whz_status: Mapped[str] = mapped_column(String(60), nullable=False, default="unavailable")
    baz_status: Mapped[str] = mapped_column(String(60), nullable=False, default="unavailable")
    overall_status: Mapped[str] = mapped_column(String(50), nullable=False, default="normal")
    calculation_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False, default="")
    disclaimer: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="Screening decision support only; not a clinical diagnosis. Review by qualified healthcare staff is required.",
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    measurement: Mapped["GrowthMeasurement"] = relationship("GrowthMeasurement", back_populates="assessment")
    child: Mapped["Child"] = relationship("Child", back_populates="growth_assessments")


class NutritionAssessment(Base):
    __tablename__ = "nutrition_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    growth_assessment_id: Mapped[int | None] = mapped_column(ForeignKey("growth_assessments.id"), nullable=True)
    assessment_date: Mapped[date] = mapped_column(Date, nullable=False)
    dietary_diversity_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    meals_per_day: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    consumes_pulses: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    consumes_greens: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    consumes_milk_curd: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    consumes_fruits: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    consumes_eggs: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    consumes_millets: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    dietary_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    risk_level: Mapped[str] = mapped_column(String(30), nullable=False, default="low")  # low | moderate | high
    triggered_rules: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    explanation_items: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    recommendations: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    education_points: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    reference_sources: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    assessed_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="nutrition_assessments")


class AnemiaScreening(Base):
    __tablename__ = "anemia_screenings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    screening_date: Mapped[date] = mapped_column(Date, nullable=False)
    hemoglobin_value: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="g/dL")
    normalized_hb_g_dl: Mapped[float] = mapped_column(Float, nullable=False)
    altitude_meters: Mapped[float] = mapped_column(Float, nullable=False, default=45.0)
    altitude_adjusted_hb_g_dl: Mapped[float] = mapped_column(Float, nullable=False)
    testing_method: Mapped[str] = mapped_column(String(80), nullable=False)
    threshold_used: Mapped[str] = mapped_column(String(120), nullable=False)
    reference_standard: Mapped[str] = mapped_column(String(180), nullable=False)
    screening_status: Mapped[str] = mapped_column(String(50), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(50), nullable=False, default="verified_by_clinician")
    recommended_follow_up: Mapped[str] = mapped_column(Text, nullable=False, default="")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    recorded_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="anemia_screenings")
    recorded_by: Mapped["User | None"] = relationship("User")


class Alert(Base):
    __tablename__ = "alerts"
    __table_args__ = (
        Index("ix_alerts_status_priority", "status", "priority"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="routine")  # high | medium | routine
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    rule_reference: Mapped[str] = mapped_column(String(180), nullable=False)
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="open")  # open | acknowledged | in_progress | resolved
    assigned_to_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    source_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    source_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="alerts")
    assigned_to: Mapped["User | None"] = relationship("User")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True)
    alert_id: Mapped[int | None] = mapped_column(ForeignKey("alerts.id"), nullable=True)
    assigned_to_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    scheduled_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending")  # pending | scheduled | in_progress | completed | referred
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="routine")
    action_plan: Mapped[str] = mapped_column(Text, nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    outcome: Mapped[str] = mapped_column(Text, nullable=False, default="")
    history: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="follow_ups")
    alert: Mapped["Alert | None"] = relationship("Alert")
    assigned_to: Mapped["User | None"] = relationship("User", foreign_keys=[assigned_to_user_id])


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    child_id: Mapped[int | None] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    notification_type: Mapped[str] = mapped_column(String(30), nullable=False, default="in_app")
    is_simulated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    child_id: Mapped[int | None] = mapped_column(ForeignKey("children.id", ondelete="CASCADE"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(60), nullable=False)
    entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    details: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    actor: Mapped["User | None"] = relationship("User")


class SyncQueueRecord(Base):
    __tablename__ = "sync_queue"
    __table_args__ = (UniqueConstraint("client_mutation_id", name="uq_sync_client_mutation_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    client_mutation_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(60), nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    client_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="synced")
    server_entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    resolution_note: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class MCPCard(Base):
    __tablename__ = "mother_child_mcp_cards"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_uid: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    centre_id: Mapped[int] = mapped_column(ForeignKey("centres.id"), nullable=False, index=True)
    child_id: Mapped[int | None] = mapped_column(
        ForeignKey("children.id", ondelete="SET NULL"), unique=True, nullable=True, index=True
    )

    # Mother & Early Pregnancy Registration
    mother_name: Mapped[str] = mapped_column(String(150), nullable=False)
    mother_age: Mapped[int] = mapped_column(Integer, nullable=False, default=24)
    mother_phone: Mapped[str] = mapped_column(String(30), nullable=False)
    blood_group: Mapped[str] = mapped_column(String(16), nullable=False, default="O+")
    mother_height_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    pre_pregnancy_weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    lmp_date: Mapped[date] = mapped_column(Date, nullable=False)
    edd_date: Mapped[date] = mapped_column(Date, nullable=False)
    gravida: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    parity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    miscarriages: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    previous_children_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    previous_children: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    pregnancy_status: Mapped[str] = mapped_column(String(30), nullable=False, default="pregnant")  # pregnant | delivered | postnatal
    high_risk_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Maternal Conditions & Medications (Iron & Calcium)
    has_low_hemoglobin: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_bone_problem: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    iron_medication_provided: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    calcium_medication_provided: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Child Nutrition & IYCF Milestones
    breastfed_within_1hr: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    exclusive_breastfeeding_months: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    complementary_feeding_started: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    vitamin_a_doses_given: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    ifa_syrup_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    nutrition_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    created_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    centre: Mapped["Centre"] = relationship("Centre")
    child: Mapped["Child | None"] = relationship("Child", back_populates="mother_mcp_card")
    blood_tests: Mapped[list["MaternalBloodTest"]] = relationship(
        "MaternalBloodTest", back_populates="mcp_card", cascade="all, delete-orphan"
    )
    vaccinations: Mapped[list["VaccinationRecord"]] = relationship(
        "VaccinationRecord", back_populates="mcp_card", cascade="all, delete-orphan"
    )


class MaternalBloodTest(Base):
    __tablename__ = "maternal_blood_tests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_card_id: Mapped[int] = mapped_column(ForeignKey("mother_child_mcp_cards.id", ondelete="CASCADE"), nullable=False, index=True)
    test_date: Mapped[date] = mapped_column(Date, nullable=False)
    trimester: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    bp_systolic: Mapped[int] = mapped_column(Integer, nullable=False, default=118)
    bp_diastolic: Mapped[int] = mapped_column(Integer, nullable=False, default=76)
    bp_status: Mapped[str] = mapped_column(String(40), nullable=False, default="normal")
    glucose_test_type: Mapped[str] = mapped_column(String(30), nullable=False, default="2hr_ogtt_75g")
    blood_glucose_mg_dl: Mapped[float] = mapped_column(Float, nullable=False)
    diabetes_status: Mapped[str] = mapped_column(String(40), nullable=False)
    urine_albumin: Mapped[str] = mapped_column(String(20), nullable=False, default="negative")
    urine_sugar: Mapped[str] = mapped_column(String(20), nullable=False, default="negative")
    urine_test_status: Mapped[str] = mapped_column(String(40), nullable=False, default="normal")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    recorded_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    mcp_card: Mapped["MCPCard"] = relationship("MCPCard", back_populates="blood_tests")
    recorded_by: Mapped["User | None"] = relationship("User")


class AnonymousDonation(Base):
    """Stores donor details privately for audit while never exposing donor identity publicly."""
    __tablename__ = "anonymous_donations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    donor_name: Mapped[str] = mapped_column(String(140), nullable=False, default="")
    donor_contact: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    payment_method: Mapped[str] = mapped_column(String(30), nullable=False, default="UPI")
    upi_reference: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    amount_inr: Mapped[float] = mapped_column(Float, nullable=False)
    purpose: Mapped[str] = mapped_column(String(120), nullable=False, default="Mother & Child Nutrition Support")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class VaccinationRecord(Base):
    __tablename__ = "vaccination_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_card_id: Mapped[int] = mapped_column(ForeignKey("mother_child_mcp_cards.id", ondelete="CASCADE"), nullable=False, index=True)
    beneficiary_type: Mapped[str] = mapped_column(String(20), nullable=False)  # mother | child
    vaccine_code: Mapped[str] = mapped_column(String(40), nullable=False)
    vaccine_name: Mapped[str] = mapped_column(String(120), nullable=False)
    protects_against: Mapped[str] = mapped_column(String(220), nullable=False, default="")
    age_milestone: Mapped[str] = mapped_column(String(80), nullable=False, default="At Birth")
    is_major: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    given_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="due")  # due | given | overdue | missed
    batch_number: Mapped[str] = mapped_column(String(60), nullable=False, default="")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    recorded_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    mcp_card: Mapped["MCPCard"] = relationship("MCPCard", back_populates="vaccinations")
    recorded_by: Mapped["User | None"] = relationship("User")


class MCPCardRecord(Base):
    """Digital Mother and Child Protection (MCP) Card linked 1-to-1 with a registered child."""

    __tablename__ = "mcp_cards"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    mcp_card_number: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)

    # Maternal details
    mother_name: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    mother_age_years: Mapped[int | None] = mapped_column(Integer, nullable=True)
    mother_blood_group: Mapped[str] = mapped_column(String(12), nullable=False, default="")
    mother_phone: Mapped[str] = mapped_column(String(30), nullable=False, default="")
    antenatal_visits_count: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    tt_immunization_status: Mapped[str] = mapped_column(String(60), nullable=False, default="TT-1 & TT-2 Completed")
    maternal_hb_g_dl: Mapped[float | None] = mapped_column(Float, nullable=True)
    ifa_tablets_received: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    maternal_risk_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Birth & neonatal details
    birth_weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    birth_length_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    gestational_age_weeks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    delivery_type: Mapped[str] = mapped_column(String(30), nullable=False, default="normal")
    place_of_birth: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    cry_at_birth: Mapped[str] = mapped_column(String(40), nullable=False, default="immediate")
    early_breastfeeding_initiated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    # Counselling notes
    counselling_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    created_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    updated_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    child: Mapped["Child"] = relationship("Child", back_populates="mcp_card")
    vaccinations: Mapped[list["MCPVaccination"]] = relationship(
        "MCPVaccination", back_populates="mcp_card", cascade="all, delete-orphan"
    )
    checkups: Mapped[list["MCPHealthCheckup"]] = relationship(
        "MCPHealthCheckup", back_populates="mcp_card", cascade="all, delete-orphan"
    )
    documents: Mapped[list["MCPDocument"]] = relationship(
        "MCPDocument", back_populates="mcp_card", cascade="all, delete-orphan"
    )


class MCPVaccination(Base):
    """Immunization schedule & dose history on the Digital MCP Card."""

    __tablename__ = "mcp_vaccinations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_card_id: Mapped[int] = mapped_column(
        ForeignKey("mcp_cards.id", ondelete="CASCADE"), nullable=False, index=True
    )
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True
    )
    vaccine_name: Mapped[str] = mapped_column(String(80), nullable=False)
    dose_label: Mapped[str] = mapped_column(String(60), nullable=False, default="")
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    administered_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="completed")
    batch_number: Mapped[str] = mapped_column(String(60), nullable=False, default="")
    administered_by: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    mcp_card: Mapped["MCPCardRecord"] = relationship("MCPCardRecord", back_populates="vaccinations")


class MCPHealthCheckup(Base):
    """Health check-up and maternal/child counselling visits on the Digital MCP Card."""

    __tablename__ = "mcp_health_checkups"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_card_id: Mapped[int] = mapped_column(
        ForeignKey("mcp_cards.id", ondelete="CASCADE"), nullable=False, index=True
    )
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True
    )
    checkup_date: Mapped[date] = mapped_column(Date, nullable=False)
    visit_type: Mapped[str] = mapped_column(String(40), nullable=False, default="routine_awc")
    temperature_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    findings: Mapped[str] = mapped_column(Text, nullable=False, default="")
    counselling_given: Mapped[str] = mapped_column(Text, nullable=False, default="")
    vitamin_a_given: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    deworming_given: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    recorded_by_name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    mcp_card: Mapped["MCPCardRecord"] = relationship("MCPCardRecord", back_populates="checkups")


class MCPDocument(Base):
    """Securely stored uploaded MCP card images (JPG/JPEG/PNG)."""

    __tablename__ = "mcp_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mcp_card_id: Mapped[int] = mapped_column(
        ForeignKey("mcp_cards.id", ondelete="CASCADE"), nullable=False, index=True
    )
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"), nullable=False, index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    content_type: Mapped[str] = mapped_column(String(40), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_checksum: Mapped[str] = mapped_column(String(64), nullable=False)
    caption: Mapped[str] = mapped_column(String(200), nullable=False, default="Uploaded MCP Card Image")
    uploaded_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    mcp_card: Mapped["MCPCardRecord"] = relationship("MCPCardRecord", back_populates="documents")
