from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Any

import pygrowthstandards as pgs
from pygrowthstandards.functional.data import DATA, GrowthTable, get_lms
from pygrowthstandards.utils.errors import NoReferenceDataException
from pygrowthstandards.utils.stats import calculate_value_for_z_score, calculate_z_score

WHO_UNDER5_REF = "WHO Child Growth Standards (0–5 years, 2006)"
WHO_SCHOOL_REF = "WHO Growth Reference for School-aged Children & Adolescents (5–19 years, 2007)"
SCREENING_DISCLAIMER = (
    "Screening decision support based on WHO LMS reference standards; not a medical diagnosis. "
    "Flagged indicators require review by a qualified healthcare professional."
)


@dataclass
class GrowthCalculationResult:
    age_months: float
    age_days: int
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
    disclaimer: str = SCREENING_DISCLAIMER


def _classify_z(z: float | None, indicator: str) -> str:
    if z is None:
        return "unavailable"
    if indicator == "haz":
        if z < -3.0:
            return "severe_stunting_indicator"
        if z < -2.0:
            return "moderate_stunting_indicator"
        if z > 3.0:
            return "very_tall_for_age"
        return "normal"
    if indicator == "waz":
        if z < -3.0:
            return "severe_underweight_indicator"
        if z < -2.0:
            return "moderate_underweight_indicator"
        if z > 2.0:
            return "high_weight_for_age"
        return "normal"
    if indicator in ("whz", "baz"):
        if z < -3.0:
            return "severe_thinness_wasting_indicator"
        if z < -2.0:
            return "moderate_thinness_wasting_indicator"
        if z > 2.0:
            return "overweight_indicator"
        if z > 1.0:
            return "possible_overweight_risk"
        return "normal"
    return "normal"


def _round_or_none(val: float | None) -> float | None:
    if val is None:
        return None
    return round(float(val), 2)


def _compute_whz(weight_kg: float, adjusted_height_cm: float, sex_code: str, age_days: int) -> tuple[float | None, str | None]:
    """Compute Weight-for-Length (0-2y) or Weight-for-Height (2-5y) using official WHO LMS tables."""
    if age_days > 1826:
        return None, "WHZ applies to children under 5 years (0–60 months); WHO 2007 uses BMI-for-age (BAZ) for 5–19 years."

    age_group = "0-2" if age_days <= 730 else "2-5"
    min_h, max_h = (45.0, 110.0) if age_group == "0-2" else (65.0, 120.0)
    if adjusted_height_cm < min_h or adjusted_height_cm > max_h:
        return None, f"Height {adjusted_height_cm:.1f} cm outside WHO {age_group}y WHZ reference span ({min_h}–{max_h} cm)."

    try:
        table = GrowthTable.from_data(DATA, "child_growth", age_group, "weight", sex_code.lower(), "stature")
        lms = get_lms(table, adjusted_height_cm)
        z = calculate_z_score(weight_kg, *lms)
        return z, None
    except (NoReferenceDataException, KeyError, ValueError) as exc:
        return None, f"WHZ calculation unavailable: {exc}"


def evaluate_growth_measurement(
    *,
    dob: date,
    measurement_date: date,
    gender: str,
    height_cm: float,
    weight_kg: float,
    measurement_method: str,
) -> GrowthCalculationResult:
    """Calculate exact WHO Z-scores using bundled pygrowthstandards LMS tables."""
    age_days = (measurement_date - dob).days
    if age_days < 0:
        raise ValueError("Measurement date cannot be earlier than date of birth.")

    age_months = round(age_days / 30.4375, 1)
    sex_code = "M" if gender.lower() == "male" else "F"

    # WHO 2006 recumbent vs standing height adjustment convention (0.7 cm)
    adjusted_height_cm = float(height_cm)
    adjustment_note = ""
    if age_days < 731 and measurement_method == "standing_height":
        adjusted_height_cm += 0.7
        adjustment_note = "Applied WHO +0.7 cm recumbent-length adjustment for standing measurement under 24 months."
    elif age_days >= 731 and measurement_method == "recumbent_length":
        adjusted_height_cm -= 0.7
        adjustment_note = "Applied WHO -0.7 cm standing-height adjustment for recumbent measurement at >=24 months."

    reference_standard = WHO_UNDER5_REF if age_days <= 1826 else WHO_SCHOOL_REF
    notes: list[str] = []
    if adjustment_note:
        notes.append(adjustment_note)

    if age_days > 6940:
        notes.append("Age exceeds WHO 5–19 years (6940 days) reference upper bound; Z-scores unavailable.")
        return GrowthCalculationResult(
            age_months=age_months,
            age_days=age_days,
            reference_standard=reference_standard,
            waz=None,
            haz=None,
            whz=None,
            baz=None,
            waz_status="unavailable",
            haz_status="unavailable",
            whz_status="unavailable",
            baz_status="unavailable",
            overall_status="calculation_unavailable",
            calculation_notes=" ".join(notes),
            explanation="Child age exceeds the 19-year (228-month) WHO Growth Reference boundary.",
            recommended_action="Record adult/adolescent clinical assessment directly with healthcare staff.",
        )

    # HAZ (Height-for-age: 0-19 years)
    haz: float | None = None
    try:
        haz = pgs.functional.zscore("stature", adjusted_height_cm, sex=sex_code, age_days=age_days)
    except (NoReferenceDataException, ValueError) as exc:
        notes.append(f"HAZ unavailable: {exc}")

    # WAZ (Weight-for-age: 0-10 years / up to 3622 days in WHO reference)
    waz: float | None = None
    if age_days <= 3622:
        try:
            waz = pgs.functional.zscore("weight", weight_kg, sex=sex_code, age_days=age_days)
        except (NoReferenceDataException, ValueError) as exc:
            notes.append(f"WAZ unavailable: {exc}")
    else:
        notes.append("WAZ is not defined by WHO Growth Reference above 10 years (120 months); BAZ and HAZ are used.")

    # BAZ (BMI-for-age: 0-19 years)
    bmi = weight_kg / ((adjusted_height_cm / 100.0) ** 2)
    baz: float | None = None
    try:
        baz = pgs.functional.zscore("body_mass_index", bmi, sex=sex_code, age_days=age_days)
    except (NoReferenceDataException, ValueError) as exc:
        notes.append(f"BAZ unavailable: {exc}")

    # WHZ (Weight-for-height/length: under 5 years)
    whz, whz_note = _compute_whz(weight_kg, adjusted_height_cm, sex_code, age_days)
    if whz_note:
        notes.append(whz_note)

    waz_r = _round_or_none(waz)
    haz_r = _round_or_none(haz)
    whz_r = _round_or_none(whz)
    baz_r = _round_or_none(baz)

    waz_status = _classify_z(waz_r, "waz")
    haz_status = _classify_z(haz_r, "haz")
    whz_status = _classify_z(whz_r, "whz") if age_days <= 1826 else "not_applicable_over_5y"
    baz_status = _classify_z(baz_r, "baz")

    scored = [z for z in (waz_r, haz_r, whz_r, baz_r) if z is not None]
    if not scored:
        overall_status = "calculation_unavailable"
    elif any(z < -3.0 for z in scored):
        overall_status = "severe_concern"
    elif any(z < -2.0 for z in scored) or (baz_r is not None and baz_r > 2.0) or (whz_r is not None and whz_r > 2.0):
        overall_status = "moderate_concern"
    else:
        overall_status = "normal"

    findings: list[str] = []
    if haz_r is not None and haz_r < -2.0:
        findings.append(f"HAZ {haz_r:+.2f} (< -2.0 SD indicates potential stunting)")
    if waz_r is not None and waz_r < -2.0:
        findings.append(f"WAZ {waz_r:+.2f} (< -2.0 SD indicates potential underweight)")
    if whz_r is not None and whz_r < -2.0:
        findings.append(f"WHZ {whz_r:+.2f} (< -2.0 SD indicates potential wasting)")
    if baz_r is not None and baz_r < -2.0:
        findings.append(f"BAZ {baz_r:+.2f} (< -2.0 SD indicates potential thinness)")
    if (baz_r is not None and baz_r > 2.0) or (whz_r is not None and whz_r > 2.0):
        findings.append("BMI/Weight-for-height Z-score > +2.0 SD indicates potential overweight")

    if not findings:
        explanation = (
            f"All calculated WHO Z-scores at {age_months:.1f} months fall within the -2.0 to +2.0 SD reference band "
            f"(BMI {bmi:.1f} kg/m²)."
        )
        recommended_action = "Continue routine monthly/quarterly growth monitoring and balanced age-appropriate nutrition."
    else:
        explanation = "; ".join(findings) + f". Evaluated using {reference_standard}."
        if overall_status == "severe_concern":
            recommended_action = (
                "Priority referral for qualified medical review (PHC/NRC/RBSK) and repeat anthropometric verification within 7 days."
            )
        else:
            recommended_action = (
                "Schedule nutrition counselling and follow-up anthropometric re-measurement within 14–30 days."
            )

    return GrowthCalculationResult(
        age_months=age_months,
        age_days=age_days,
        reference_standard=reference_standard,
        waz=waz_r,
        haz=haz_r,
        whz=whz_r,
        baz=baz_r,
        waz_status=waz_status,
        haz_status=haz_status,
        whz_status=whz_status,
        baz_status=baz_status,
        overall_status=overall_status,
        calculation_notes=" ".join(notes) if notes else f"Computed via pygrowthstandards LMS tables ({reference_standard}).",
        explanation=explanation,
        recommended_action=recommended_action,
    )


def get_who_reference_curve(
    gender: str,
    indicator: str,
    min_age_months: int = 0,
    max_age_months: int = 60,
) -> list[dict[str, Any]]:
    """Return WHO reference curves (-2 SD, Median, +2 SD) from official LMS tables for charting."""
    sex_code = "m" if gender.lower() == "male" else "f"
    meas = "weight" if indicator == "weight" else "stature"
    points: list[dict[str, Any]] = []

    step = 1 if (max_age_months - min_age_months) <= 24 else 3
    for m in range(max(0, min_age_months), min(228, max_age_months) + 1, step):
        age_days = int(round(m * 30.4375))
        if meas == "weight" and age_days > 3622:
            continue
        if age_days <= 1826:
            name = "child_growth"
            age_group = "0-2" if age_days <= 730 else "2-5"
        else:
            name = "growth"
            age_group = "5-10" if age_days <= 3622 else "10-19"

        try:
            table = GrowthTable.from_data(DATA, name, age_group, meas, sex_code, "age")
            lms = get_lms(table, age_days)
            sd_neg2 = round(calculate_value_for_z_score(-2.0, *lms), 2)
            median = round(calculate_value_for_z_score(0.0, *lms), 2)
            sd_pos2 = round(calculate_value_for_z_score(2.0, *lms), 2)
            points.append({
                "age_months": m,
                "sd_neg2": sd_neg2,
                "median": median,
                "sd_pos2": sd_pos2,
            })
        except Exception:
            continue
    return points
