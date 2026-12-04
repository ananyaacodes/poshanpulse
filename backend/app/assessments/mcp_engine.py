from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import TypedDict


class VaccineTemplateItem(TypedDict):
    beneficiary_type: str
    vaccine_code: str
    vaccine_name: str
    protects_against: str
    age_milestone: str
    offset_days: int
    is_major: bool
    female_only: bool


MOTHER_VACCINE_TEMPLATE: list[VaccineTemplateItem] = [
    {
        "beneficiary_type": "mother",
        "vaccine_code": "TD-1",
        "vaccine_name": "Td-1 (Tetanus & Diphtheria)",
        "protects_against": "Maternal & Neonatal Tetanus, Diphtheria",
        "age_milestone": "Early Pregnancy (First ANC)",
        "offset_days": 84,
        "is_major": True,
        "female_only": False,
    },
    {
        "beneficiary_type": "mother",
        "vaccine_code": "TD-2",
        "vaccine_name": "Td-2 (Tetanus & Diphtheria)",
        "protects_against": "Maternal & Neonatal Tetanus, Diphtheria",
        "age_milestone": "4 Weeks After Td-1",
        "offset_days": 112,
        "is_major": True,
        "female_only": False,
    },
    {
        "beneficiary_type": "mother",
        "vaccine_code": "TD-BOOSTER",
        "vaccine_name": "Td-Booster",
        "protects_against": "Tetanus & Diphtheria (if 2 Td doses given within 3 yrs)",
        "age_milestone": "Early Pregnancy (Repeat Pregnancy)",
        "offset_days": 84,
        "is_major": False,
        "female_only": False,
    },
]


# Focused 4-vaccine childhood schedule (starting at birth)
CHILD_VACCINE_TEMPLATE: list[VaccineTemplateItem] = [
    {
        "beneficiary_type": "child",
        "vaccine_code": "BCG",
        "vaccine_name": "BCG",
        "protects_against": "Childhood Tuberculosis (TB)",
        "age_milestone": "At Birth",
        "offset_days": 0,
        "is_major": True,
        "female_only": False,
    },
    {
        "beneficiary_type": "child",
        "vaccine_code": "OPV",
        "vaccine_name": "OPV (Oral Polio Vaccine)",
        "protects_against": "Poliomyelitis (Polio) — Birth, 6, 10, 14 Weeks & Booster",
        "age_milestone": "At Birth onwards",
        "offset_days": 0,
        "is_major": True,
        "female_only": False,
    },
    {
        "beneficiary_type": "child",
        "vaccine_code": "PENTAVALENT",
        "vaccine_name": "Pentavalent",
        "protects_against": "Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib",
        "age_milestone": "6, 10 & 14 Weeks",
        "offset_days": 42,
        "is_major": True,
        "female_only": False,
    },
    {
        "beneficiary_type": "child",
        "vaccine_code": "MR",
        "vaccine_name": "MR (Measles-Rubella)",
        "protects_against": "Measles and Rubella",
        "age_milestone": "9–12 Months & 16–24 Months",
        "offset_days": 274,
        "is_major": True,
        "female_only": False,
    },
]


@dataclass
class MaternalBloodTestEvaluation:
    bp_status: str
    diabetes_status: str
    summary_note: str


def calculate_edd(lmp_date: date) -> date:
    """Naegele's rule: Expected Delivery Date = LMP + 280 days."""
    return lmp_date + timedelta(days=280)


def evaluate_maternal_blood_test(
    *,
    bp_systolic: int,
    bp_diastolic: int,
    glucose_test_type: str,
    blood_glucose_mg_dl: float,
) -> MaternalBloodTestEvaluation:
    """Evaluate maternal Blood Pressure (BP) and Diabetes (blood glucose) screening."""
    if bp_systolic >= 140 or bp_diastolic >= 90:
        bp_status = "high_bp_risk"
    elif bp_systolic >= 120 or bp_diastolic >= 80:
        bp_status = "elevated"
    elif bp_systolic < 90 or bp_diastolic < 60:
        bp_status = "low_bp"
    else:
        bp_status = "normal"

    if glucose_test_type == "fasting":
        gdm_flag = blood_glucose_mg_dl >= 92.0
    elif glucose_test_type == "random":
        gdm_flag = blood_glucose_mg_dl >= 200.0
    else:
        gdm_flag = blood_glucose_mg_dl >= 140.0

    diabetes_status = "gestational_diabetes_risk" if gdm_flag else "normal"

    notes = []
    if bp_status == "high_bp_risk":
        notes.append(f"High BP ({bp_systolic}/{bp_diastolic} mmHg >= 140/90) requires Government Doctor review")
    elif bp_status == "elevated":
        notes.append(f"Borderline BP ({bp_systolic}/{bp_diastolic} mmHg) — monitor at weekly ANC visit")
    elif bp_status == "low_bp":
        notes.append(f"Low BP ({bp_systolic}/{bp_diastolic} mmHg) — hydration and doctor check advised")

    if gdm_flag:
        notes.append(f"Elevated blood glucose ({blood_glucose_mg_dl:.0f} mg/dL on {glucose_test_type}) requires GDM review")

    if not notes:
        notes.append("Blood pressure and blood glucose within normal antenatal limits.")

    return MaternalBloodTestEvaluation(
        bp_status=bp_status,
        diabetes_status=diabetes_status,
        summary_note="; ".join(notes),
    )
