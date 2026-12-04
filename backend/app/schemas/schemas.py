from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=160)
    password: str = Field(..., min_length=4, max_length=128)


class UserSummary(ORMModel):
    id: int
    email: str
    full_name: str
    role: str
    role_display_name: str
    institution_id: int | None = None
    institution_name: str | None = None
    centre_id: int | None = None
    centre_name: str | None = None
    preferred_language: str = "en"
    permissions: list[str] = []


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class UserCreateRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=160)
    full_name: str = Field(..., min_length=2, max_length=140)
    password: str = Field(..., min_length=6, max_length=128)
    role_name: Literal["administrator", "anganwadi_worker", "school_staff", "healthcare_professional"]
    institution_id: int | None = None
    centre_id: int | None = None
    phone: str | None = None


class CentreResponse(ORMModel):
    id: int
    institution_id: int
    institution_name: str | None = None
    code: str
    name: str
    centre_type: str
    village: str
    block: str
    district: str
    altitude_meters: float


class InstitutionResponse(ORMModel):
    id: int
    code: str
    name: str
    institution_type: str
    district: str
    state: str


class ChildCreateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    date_of_birth: date
    gender: Literal["male", "female"]
    guardian_name: str = Field(..., min_length=2, max_length=140)
    guardian_relationship: str = Field(default="Mother", max_length=60)
    guardian_phone: str = Field(..., min_length=8, max_length=30)
    village: str = Field(..., min_length=2, max_length=120)
    district: str = Field(..., min_length=2, max_length=100)
    centre_id: int
    registration_date: date | None = None
    consent_given: bool = True
    consent_recorded_by: str = Field(default="Frontline Worker", max_length=140)
    dietary_preference: Literal["vegetarian", "eggetarian", "non_vegetarian"] = "vegetarian"
    food_allergies: str = Field(default="None reported", max_length=255)
    initial_notes: str = Field(default="", max_length=1000)
    initial_height_cm: float | None = Field(default=None, ge=35.0, le=200.0)
    initial_weight_kg: float | None = Field(default=None, ge=1.2, le=120.0)
    measurement_method: Literal["recumbent_length", "standing_height"] | None = None
    client_temp_id: str | None = None


class ChildUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    village: str | None = None
    district: str | None = None
    guardian_name: str | None = None
    guardian_phone: str | None = None
    dietary_preference: Literal["vegetarian", "eggetarian", "non_vegetarian"] | None = None
    food_allergies: str | None = None
    initial_notes: str | None = None
    monitoring_status: Literal["active", "attention_needed", "under_follow_up"] | None = None
    updated_at: datetime | None = None


class GrowthMeasurementCreate(BaseModel):
    child_id: int
    measurement_date: date
    height_cm: float = Field(..., ge=35.0, le=200.0)
    weight_kg: float = Field(..., ge=1.2, le=120.0)
    measurement_method: Literal["recumbent_length", "standing_height"]
    measurement_context: Literal["routine_monthly", "follow_up", "campaign", "initial_intake"] = "routine_monthly"
    client_temp_id: str | None = None


class GrowthAssessmentOut(ORMModel):
    id: int
    measurement_id: int
    child_id: int
    assessment_date: date
    reference_standard: str
    waz: float | None
    haz: float | None
    whz: float | None
    baz: float | None
    waz_status: str
    haz_status: str
    whz_status: str
    baz_status: str
    overall_status: str
    calculation_notes: str
    explanation: str
    recommended_action: str
    disclaimer: str
    created_at: datetime


class GrowthMeasurementOut(ORMModel):
    id: int
    child_id: int
    measurement_date: date
    age_months: float
    height_cm: float
    weight_kg: float
    measurement_method: str
    measurement_context: str
    recorded_by_name: str | None = None
    assessment: GrowthAssessmentOut | None = None
    created_at: datetime


class NutritionAssessmentCreate(BaseModel):
    child_id: int
    assessment_date: date | None = None
    meals_per_day: int = Field(default=3, ge=1, le=8)
    consumes_pulses: bool = True
    consumes_greens: bool = True
    consumes_milk_curd: bool = True
    consumes_fruits: bool = True
    consumes_eggs: bool = False
    consumes_millets: bool = False
    dietary_notes: str = Field(default="", max_length=1000)


class NutritionAssessmentOut(ORMModel):
    id: int
    child_id: int
    growth_assessment_id: int | None
    assessment_date: date
    dietary_diversity_score: int | None
    meals_per_day: int
    consumes_pulses: bool
    consumes_greens: bool
    consumes_milk_curd: bool
    consumes_fruits: bool
    consumes_eggs: bool
    consumes_millets: bool
    dietary_notes: str
    risk_level: str
    triggered_rules: list[dict[str, Any]]
    explanation_items: list[dict[str, Any]]
    recommendations: list[str]
    education_points: list[str]
    reference_sources: list[str]
    assessed_by_name: str | None = None
    created_at: datetime


class AnemiaScreeningCreate(BaseModel):
    child_id: int
    screening_date: date
    hemoglobin_value: float = Field(..., ge=2.0, le=220.0)
    unit: Literal["g/dL", "g/L"] = "g/dL"
    testing_method: Literal["digital_hemoglobinometer", "hemocue", "cyanmethemoglobin_lab", "sahli_method"] = "digital_hemoglobinometer"
    notes: str = Field(default="", max_length=1000)


class AnemiaScreeningOut(ORMModel):
    id: int
    child_id: int
    screening_date: date
    hemoglobin_value: float
    unit: str
    normalized_hb_g_dl: float
    altitude_meters: float
    altitude_adjusted_hb_g_dl: float
    testing_method: str
    threshold_used: str
    reference_standard: str
    screening_status: str
    verification_status: str
    recommended_follow_up: str
    notes: str
    recorded_by_name: str | None = None
    created_at: datetime


class AlertCreate(BaseModel):
    child_id: int
    category: Literal[
        "growth_assessment_required",
        "potential_nutrition_concern",
        "screening_result_requiring_review",
        "missed_assessment",
        "follow_up_overdue",
        "new_measurement_required",
    ]
    priority: Literal["high", "medium", "routine"]
    title: str = Field(..., min_length=3, max_length=180)
    reason: str = Field(..., min_length=5, max_length=1000)
    rule_reference: str = Field(default="Manual clinical/worker flag", max_length=180)
    recommended_action: str = Field(..., min_length=5, max_length=1000)
    assigned_to_user_id: int | None = None


class AlertUpdate(BaseModel):
    status: Literal["open", "acknowledged", "in_progress", "resolved"] | None = None
    priority: Literal["high", "medium", "routine"] | None = None
    assigned_to_user_id: int | None = None


class FollowUpCreate(BaseModel):
    child_id: int
    alert_id: int | None = None
    assigned_to_user_id: int | None = None
    scheduled_date: date
    priority: Literal["high", "medium", "routine"] = "medium"
    action_plan: str = Field(..., min_length=5, max_length=1000)
    notes: str = Field(default="", max_length=1000)


class FollowUpUpdate(BaseModel):
    status: Literal["pending", "scheduled", "in_progress", "completed", "referred"] | None = None
    assigned_to_user_id: int | None = None
    scheduled_date: date | None = None
    notes: str | None = None
    outcome: str | None = None


class SyncMutation(BaseModel):
    client_mutation_id: str = Field(..., min_length=6, max_length=100)
    entity_type: Literal["child", "growth_measurement", "follow_up_update"]
    client_updated_at: datetime | None = None
    payload: dict[str, Any]


class SyncBatchRequest(BaseModel):
    mutations: list[SyncMutation]


class PreviousChildInfo(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    age_or_dob: str = Field(default="", max_length=40)
    gender: Literal["male", "female"] = "female"
    living_status: Literal["living", "deceased"] = "living"
    notes: str = Field(default="", max_length=250)


class MCPCardCreate(BaseModel):
    centre_id: int
    child_id: int | None = None
    mother_name: str = Field(..., min_length=2, max_length=150)
    mother_age: int = Field(default=24, ge=15, le=55)
    mother_phone: str = Field(..., min_length=8, max_length=30)
    blood_group: str = Field(default="O+", max_length=16)
    mother_height_cm: float | None = Field(default=None, ge=100.0, le=220.0)
    pre_pregnancy_weight_kg: float | None = Field(default=None, ge=25.0, le=180.0)
    lmp_date: date
    edd_date: date | None = None
    gravida: int = Field(default=1, ge=1, le=20)
    parity: int = Field(default=0, ge=0, le=20)
    miscarriages: int = Field(default=0, ge=0, le=20)
    previous_children_count: int = Field(default=0, ge=0, le=10)
    previous_children: list[PreviousChildInfo] = Field(default_factory=list)
    pregnancy_status: Literal["pregnant", "delivered", "postnatal"] = "pregnant"
    high_risk_notes: str = Field(default="", max_length=1000)
    has_low_hemoglobin: bool = False
    has_bone_problem: bool = False
    iron_medication_provided: bool = False
    calcium_medication_provided: bool = False
    breastfed_within_1hr: bool = False
    exclusive_breastfeeding_months: int = Field(default=0, ge=0, le=24)
    complementary_feeding_started: bool = False
    vitamin_a_doses_given: int = Field(default=0, ge=0, le=9)
    ifa_syrup_active: bool = False
    nutrition_notes: str = Field(default="", max_length=1000)


class MotherMCPCardUpdate(BaseModel):
    child_id: int | None = None
    mother_name: str | None = Field(default=None, min_length=2, max_length=150)
    mother_age: int | None = Field(default=None, ge=15, le=55)
    mother_phone: str | None = None
    blood_group: str | None = None
    mother_height_cm: float | None = Field(default=None, ge=100.0, le=220.0)
    pre_pregnancy_weight_kg: float | None = Field(default=None, ge=25.0, le=180.0)
    lmp_date: date | None = None
    edd_date: date | None = None
    gravida: int | None = Field(default=None, ge=1, le=20)
    parity: int | None = Field(default=None, ge=0, le=20)
    miscarriages: int | None = Field(default=None, ge=0, le=20)
    previous_children_count: int | None = Field(default=None, ge=0, le=10)
    previous_children: list[PreviousChildInfo] | None = None
    pregnancy_status: Literal["pregnant", "delivered", "postnatal"] | None = None
    high_risk_notes: str | None = None
    has_low_hemoglobin: bool | None = None
    has_bone_problem: bool | None = None
    iron_medication_provided: bool | None = None
    calcium_medication_provided: bool | None = None
    breastfed_within_1hr: bool | None = None
    exclusive_breastfeeding_months: int | None = Field(default=None, ge=0, le=24)
    complementary_feeding_started: bool | None = None
    vitamin_a_doses_given: int | None = Field(default=None, ge=0, le=9)
    ifa_syrup_active: bool | None = None
    nutrition_notes: str | None = None


class MaternalBloodTestCreate(BaseModel):
    test_date: date
    trimester: int = Field(default=1, ge=1, le=3)
    bp_systolic: int = Field(..., ge=60, le=250)
    bp_diastolic: int = Field(..., ge=40, le=160)
    glucose_test_type: Literal["2hr_ogtt_75g", "fasting", "random"] = "2hr_ogtt_75g"
    blood_glucose_mg_dl: float = Field(..., ge=30.0, le=600.0)
    urine_albumin: Literal["negative", "trace", "1+", "2+", "3+", "4+"] = "negative"
    urine_sugar: Literal["negative", "trace", "1+", "2+", "3+"] = "negative"
    notes: str = Field(default="", max_length=1000)


class AnonymousDonationCreate(BaseModel):
    donor_name: str = Field(..., min_length=2, max_length=140)
    donor_contact: str = Field(..., min_length=5, max_length=80)
    payment_method: Literal["UPI"] = "UPI"
    upi_reference: str = Field(default="", max_length=100)
    amount_inr: float = Field(..., gt=0, le=10000000)
    purpose: str = Field(default="Mother & Child Nutrition Support", min_length=2, max_length=120)


class VaccinationUpdate(BaseModel):
    status: Literal["due", "given", "overdue", "missed"]
    given_date: date | None = None
    batch_number: str = Field(default="", max_length=60)
    notes: str = Field(default="", max_length=500)


class VaccinationCreate(BaseModel):
    beneficiary_type: Literal["mother", "child"]
    vaccine_code: str = Field(..., min_length=2, max_length=40)
    vaccine_name: str = Field(..., min_length=2, max_length=120)
    protects_against: str = Field(default="", max_length=220)
    age_milestone: str = Field(default="At Birth", max_length=80)
    is_major: bool = False
    due_date: date | None = None
    given_date: date | None = None
    status: Literal["due", "given", "overdue", "missed"] = "due"
    batch_number: str = Field(default="", max_length=60)
    notes: str = Field(default="", max_length=500)
class MCPCardUpdate(BaseModel):
    mcp_card_number: str | None = Field(default=None, min_length=3, max_length=40)
    mother_name: str = Field(..., min_length=2, max_length=160)
    mother_age_years: int | None = Field(default=None, ge=15, le=55)
    mother_blood_group: str = Field(default="", max_length=12)
    mother_phone: str = Field(default="", max_length=30)
    antenatal_visits_count: int = Field(default=4, ge=0, le=20)
    tt_immunization_status: str = Field(default="TT-1 & TT-2 Completed", max_length=60)
    maternal_hb_g_dl: float | None = Field(default=None, ge=3.0, le=20.0)
    ifa_tablets_received: int = Field(default=100, ge=0, le=360)
    maternal_risk_notes: str = Field(default="", max_length=1000)
    birth_weight_kg: float | None = Field(default=None, ge=0.5, le=6.5)
    birth_length_cm: float | None = Field(default=None, ge=25.0, le=65.0)
    gestational_age_weeks: int | None = Field(default=None, ge=24, le=44)
    delivery_type: Literal["normal", "cesarean", "assisted"] = "normal"
    place_of_birth: str = Field(default="", max_length=160)
    cry_at_birth: Literal["immediate", "delayed", "resuscitation_needed"] = "immediate"
    early_breastfeeding_initiated: bool = True
    counselling_notes: str = Field(default="", max_length=1500)


class MCPVaccinationCreate(BaseModel):
    vaccine_name: str = Field(..., min_length=2, max_length=80)
    dose_label: str = Field(default="", max_length=60)
    due_date: date | None = None
    administered_date: date | None = None
    status: Literal["completed", "due", "missed"] = "completed"
    batch_number: str = Field(default="", max_length=60)
    administered_by: str = Field(default="", max_length=120)
    notes: str = Field(default="", max_length=500)


class MCPVaccinationUpdate(BaseModel):
    administered_date: date | None = None
    status: Literal["completed", "due", "missed"] | None = None
    batch_number: str | None = Field(default=None, max_length=60)
    administered_by: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=500)


class MCPHealthCheckupCreate(BaseModel):
    checkup_date: date
    visit_type: Literal["postnatal", "routine_awc", "rbsk_screening", "phc_referral"] = "routine_awc"
    temperature_c: float | None = Field(default=None, ge=33.0, le=42.5)
    findings: str = Field(..., min_length=3, max_length=1000)
    counselling_given: str = Field(default="", max_length=1000)
    vitamin_a_given: bool = False
    deworming_given: bool = False
