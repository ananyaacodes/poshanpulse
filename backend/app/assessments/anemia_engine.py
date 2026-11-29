from __future__ import annotations

from dataclasses import dataclass

WHO_ANEMIA_REF = "WHO Guideline on Haemoglobin Cutoffs to Define Anaemia in Individuals and Populations (2024)"


@dataclass
class AnemiaScreeningResult:
    normalized_hb_g_dl: float
    altitude_adjusted_hb_g_dl: float
    threshold_used: str
    reference_standard: str
    screening_status: str  # within_reference | mild_concern | moderate_concern | severe_concern
    recommended_follow_up: str


def _altitude_adjustment_g_dl(altitude_meters: float) -> float:
    """
    WHO (2024) altitude adjustment for haemoglobin (subtracted from measured Hb to compare against sea-level cutoff).
    For < 1000 m, adjustment is 0.0 g/dL.
    For >= 1000 m, uses WHO 2024 continuous adjustment formula approximation from WHO 2024 table bands:
    1000-1499m: 0.2 g/dL, 1500-1999m: 0.5 g/dL, 2000-2499m: 0.8 g/dL, 2500-2999m: 1.3 g/dL, >=3000m: 1.9 g/dL.
    """
    if altitude_meters < 1000:
        return 0.0
    if altitude_meters < 1500:
        return 0.2
    if altitude_meters < 2000:
        return 0.5
    if altitude_meters < 2500:
        return 0.8
    if altitude_meters < 3000:
        return 1.3
    return 1.9


def evaluate_anemia_screening(
    *,
    age_months: float,
    gender: str,
    hemoglobin_value: float,
    unit: str,
    altitude_meters: float = 45.0,
) -> AnemiaScreeningResult:
    """
    Evaluate recorded hemoglobin against WHO 2024 cutoffs.
    Strictly a screening aid — does NOT diagnose anemia or prescribe iron supplementation/dosage.
    """
    hb_g_dl = hemoglobin_value / 10.0 if unit == "g/L" else float(hemoglobin_value)
    adjustment = _altitude_adjustment_g_dl(altitude_meters)
    adjusted_hb = round(hb_g_dl - adjustment, 2)

    # WHO 2024 age-specific thresholds (g/dL)
    if age_months < 6:
        # WHO 2024 does not establish a universal cutoff under 6 months; apply 6-23m reference only with explicit note
        cutoff_any, mild_low, mod_low = 10.5, 9.5, 7.0
        threshold_desc = "< 10.5 g/dL (Note: WHO 2024 cutoffs formally begin at 6 months; infant screening requires clinician review)"
    elif age_months < 24:
        cutoff_any, mild_low, mod_low = 10.5, 9.5, 7.0
        threshold_desc = "6–23 months: Normal >= 10.5 g/dL | Mild 9.5–10.4 | Moderate 7.0–9.4 | Severe < 7.0 g/dL"
    elif age_months < 60:
        cutoff_any, mild_low, mod_low = 11.0, 10.0, 7.0
        threshold_desc = "24–59 months: Normal >= 11.0 g/dL | Mild 10.0–10.9 | Moderate 7.0–9.9 | Severe < 7.0 g/dL"
    elif age_months < 144:
        cutoff_any, mild_low, mod_low = 11.5, 11.0, 8.0
        threshold_desc = "5–11 years: Normal >= 11.5 g/dL | Mild 11.0–11.4 | Moderate 8.0–10.9 | Severe < 8.0 g/dL"
    elif age_months < 180:
        cutoff_any, mild_low, mod_low = 12.0, 11.0, 8.0
        threshold_desc = "12–14 years: Normal >= 12.0 g/dL | Mild 11.0–11.9 | Moderate 8.0–10.9 | Severe < 8.0 g/dL"
    else:
        if gender.lower() == "male":
            cutoff_any, mild_low, mod_low = 13.0, 11.0, 8.0
            threshold_desc = ">= 15 years (Male): Normal >= 13.0 g/dL | Mild 11.0–12.9 | Moderate 8.0–10.9 | Severe < 8.0 g/dL"
        else:
            cutoff_any, mild_low, mod_low = 12.0, 11.0, 8.0
            threshold_desc = ">= 15 years (Non-pregnant Female): Normal >= 12.0 g/dL | Mild 11.0–11.9 | Moderate 8.0–10.9 | Severe < 8.0 g/dL"

    if adjusted_hb >= cutoff_any:
        status = "within_reference"
        follow_up = "Hemoglobin is within the WHO 2024 age-specific reference range. Continue routine periodic screening and iron-diverse diet."
    elif adjusted_hb >= mild_low:
        status = "mild_concern"
        follow_up = "Mild screening concern flagged. Refer for qualified healthcare review and dietary counselling; re-screen per medical officer advice."
    elif adjusted_hb >= mod_low:
        status = "moderate_concern"
        follow_up = "Moderate screening concern flagged. Prompt referral to PHC/Medical Officer for confirmatory laboratory workup and clinical management."
    else:
        status = "severe_concern"
        follow_up = "Urgent severe screening concern flagged. Immediate referral to qualified physician/CHC/district hospital for confirmatory testing and medical care."

    return AnemiaScreeningResult(
        normalized_hb_g_dl=round(hb_g_dl, 2),
        altitude_adjusted_hb_g_dl=adjusted_hb,
        threshold_used=threshold_desc,
        reference_standard=WHO_ANEMIA_REF,
        screening_status=status,
        recommended_follow_up=follow_up,
    )
