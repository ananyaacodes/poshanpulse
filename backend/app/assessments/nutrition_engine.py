from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class NutritionEngineResult:
    dietary_diversity_score: int
    risk_level: str  # low | moderate | high
    triggered_rules: list[dict[str, Any]]
    explanation_items: list[dict[str, Any]]
    recommendations: list[str]
    education_points: list[str]
    reference_sources: list[str]


REFERENCE_SOURCES = [
    "WHO Child Growth Standards (2006) & WHO Growth Reference (2007) Z-score classification thresholds",
    "WHO/UNICEF Infant and Young Child Feeding (IYCF) Minimum Dietary Diversity principles",
    "ICMR-NIN Dietary Guidelines for Indians (2024) & POSHAN Abhiyaan Nutrition Counselling Guidance",
    "WHO Guideline on Haemoglobin Cutoffs to Define Anaemia (2024)",
]


def evaluate_nutrition_intelligence(
    *,
    age_months: float,
    dietary_preference: str,
    food_allergies: str,
    meals_per_day: int,
    consumes_pulses: bool,
    consumes_greens: bool,
    consumes_milk_curd: bool,
    consumes_fruits: bool,
    consumes_eggs: bool,
    consumes_millets: bool,
    latest_growth: dict[str, Any] | None = None,
    latest_anemia: dict[str, Any] | None = None,
    dietary_notes: str = "",
) -> NutritionEngineResult:
    """
    Transparent, explainable rules-based Nutrition Intelligence Engine.
    Explicitly separates deterministic rule evaluation from clinical diagnosis.
    """
    food_flags = [
        consumes_pulses,
        consumes_greens,
        consumes_milk_curd,
        consumes_fruits,
        consumes_eggs,
        consumes_millets,
    ]
    diversity_score = sum(1 for f in food_flags if f)

    triggered_rules: list[dict[str, Any]] = []
    explanation_items: list[dict[str, Any]] = []
    recommendations: list[str] = []
    education_points: list[str] = []

    allergies_lower = (food_allergies or "").lower()
    avoid_dairy = any(k in allergies_lower for k in ("milk", "dairy", "lactose"))
    avoid_nuts = any(k in allergies_lower for k in ("peanut", "groundnut", "nut"))
    avoid_eggs = "egg" in allergies_lower or dietary_preference.lower() == "vegetarian"

    severity_points = 0

    # Rule 1: Severe anthropometric Z-score flags (< -3.0 SD)
    if latest_growth:
        waz = latest_growth.get("waz")
        haz = latest_growth.get("haz")
        whz = latest_growth.get("whz")
        baz = latest_growth.get("baz")
        ref_std = latest_growth.get("reference_standard", "WHO Growth Standards")

        severe_hits = []
        moderate_hits = []
        for label, val in (("WAZ", waz), ("HAZ", haz), ("WHZ", whz), ("BAZ", baz)):
            if val is None:
                continue
            if val < -3.0:
                severe_hits.append(f"{label} = {val:+.2f} SD")
            elif val < -2.0:
                moderate_hits.append(f"{label} = {val:+.2f} SD")

        if severe_hits:
            severity_points += 3
            rule = {
                "rule_id": "ANTHRO_SEVERE_Z",
                "indicator": "Anthropometric Z-Score (< -3.0 SD)",
                "input_used": ", ".join(severe_hits),
                "reference": f"{ref_std} (Severe threshold: < -3.0 SD)",
                "reason": "One or more validated growth Z-scores fall below -3.0 SD, indicating a severe undernutrition screening flag.",
                "next_step": "Urgent referral to PHC / Nutrition Rehabilitation Centre (NRC) for clinical evaluation and supervised nutritional management.",
                "certainty": "Deterministic rule match on verified anthropometric measurement",
            }
            triggered_rules.append(rule)
            explanation_items.append(rule)
            recommendations.append("Prioritize immediate clinical review at the nearest PHC/NRC before making major dietary interventions.")
        elif moderate_hits:
            severity_points += 2
            rule = {
                "rule_id": "ANTHRO_MODERATE_Z",
                "indicator": "Anthropometric Z-Score (-3.0 to -2.0 SD)",
                "input_used": ", ".join(moderate_hits),
                "reference": f"{ref_std} (Moderate threshold: < -2.0 SD)",
                "reason": "Validated growth indicator is between -3.0 and -2.0 SD, indicating moderate undernutrition risk requiring closer monitoring.",
                "next_step": "Increase energy-and-protein-dense home meals and schedule follow-up weight/height check within 14–30 days.",
                "certainty": "Deterministic rule match on verified anthropometric measurement",
            }
            triggered_rules.append(rule)
            explanation_items.append(rule)

        if (baz is not None and baz > 2.0) or (whz is not None and whz > 2.0):
            severity_points += 1
            val_str = f"BAZ={baz:+.2f}" if baz is not None and baz > 2.0 else f"WHZ={whz:+.2f}"
            rule = {
                "rule_id": "ANTHRO_OVERWEIGHT_Z",
                "indicator": "BMI/Weight-for-Height Z-Score (> +2.0 SD)",
                "input_used": val_str,
                "reference": f"{ref_std} (> +2.0 SD threshold)",
                "reason": "Indicator exceeds +2.0 SD, suggesting potential overweight risk.",
                "next_step": "Focus on balanced whole grains, millets, seasonal vegetables, and age-appropriate physical activity rather than restrictive dieting.",
                "certainty": "Deterministic rule match on verified anthropometric measurement",
            }
            triggered_rules.append(rule)
            explanation_items.append(rule)
    else:
        rule = {
            "rule_id": "ANTHRO_MISSING",
            "indicator": "Anthropometric Growth Record",
            "input_used": "No growth measurement recorded yet",
            "reference": "ICDS / School Health Monthly Growth Monitoring Protocol",
            "reason": "Assessment relies on dietary inputs only because height/weight Z-scores are not yet recorded.",
            "next_step": "Record height and weight measurements to complete full nutritional risk stratification.",
            "certainty": "Uncertainty noted: anthropometric data missing",
        }
        explanation_items.append(rule)

    # Rule 2: Anemia screening concern
    if latest_anemia and latest_anemia.get("screening_status") != "within_reference":
        status = latest_anemia.get("screening_status", "concern")
        hb_val = latest_anemia.get("altitude_adjusted_hb_g_dl")
        thresh = latest_anemia.get("threshold_used", "WHO 2024 Hb cutoff")
        pts = 2 if status == "severe_concern" else 1
        severity_points += pts
        rule = {
            "rule_id": "HB_SCREENING_FLAG",
            "indicator": "Hemoglobin Screening Status",
            "input_used": f"Adjusted Hb {hb_val} g/dL ({status.replace('_', ' ')})",
            "reference": f"WHO 2024 Haemoglobin Cutoffs ({thresh})",
            "reason": "Recorded hemoglobin falls below the age-specific WHO screening cutoff; dietary iron support and medical review are warranted.",
            "next_step": "Refer to qualified medical officer for confirmatory evaluation (do not self-prescribe supplements). Pair iron-rich foods with Vitamin C.",
            "certainty": "Deterministic threshold check against authorized hemoglobin record",
        }
        triggered_rules.append(rule)
        explanation_items.append(rule)
        recommendations.append("Pair iron-rich plant meals (palak/amaranth greens, ragi, chana/lentils) with Vitamin C sources (amla, lemon, guava) to aid non-heme iron absorption.")

    # Rule 3: Low dietary diversity (fewer than 4 of 6 core food groups)
    if diversity_score < 4:
        severity_points += 1 if diversity_score >= 2 else 2
        missing_groups = []
        if not consumes_pulses:
            missing_groups.append("Dal/Pulses")
        if not consumes_greens:
            missing_groups.append("Green leafy vegetables")
        if not consumes_milk_curd and not avoid_dairy:
            missing_groups.append("Milk/Curd")
        if not consumes_fruits:
            missing_groups.append("Seasonal fruits")
        if not consumes_millets:
            missing_groups.append("Millets (Ragi/Jowar/Bajra)")
        if not consumes_eggs and not avoid_eggs:
            missing_groups.append("Eggs")

        rule = {
            "rule_id": "LOW_DIETARY_DIVERSITY",
            "indicator": "Dietary Diversity Score",
            "input_used": f"{diversity_score}/6 food groups consumed regularly (missing: {', '.join(missing_groups) or 'multiple groups'})",
            "reference": "WHO/UNICEF Dietary Diversity & ICMR-NIN Food Group Guidance",
            "reason": "Consuming fewer than 4 food groups limits micronutrient and quality-protein adequacy during growth.",
            "next_step": "Gradually introduce at least 4–5 distinct local food groups daily using affordable household staples.",
            "certainty": "Based on caregiver-reported dietary intake",
        }
        triggered_rules.append(rule)
        explanation_items.append(rule)

    # Rule 4: Inadequate meal frequency
    min_expected_meals = 3 if age_months >= 24 else 4
    if meals_per_day < min_expected_meals:
        severity_points += 1
        rule = {
            "rule_id": "LOW_MEAL_FREQUENCY",
            "indicator": "Daily Meal Frequency",
            "input_used": f"{meals_per_day} meals/day at {age_months:.1f} months",
            "reference": f"WHO IYCF / ICMR-NIN Meal Frequency Guidance (>= {min_expected_meals} meals/snacks/day)",
            "reason": "Fewer daily meals than age-recommended frequency can restrict total calorie and protein intake.",
            "next_step": "Add 1–2 nutrient-dense mid-meal snacks (e.g., roasted chana-jaggery, banana, curd, or millet laddoo).",
            "certainty": "Based on caregiver-reported meal frequency",
        }
        triggered_rules.append(rule)
        explanation_items.append(rule)

    # Food-group specific locally relevant Indian suggestions respecting allergies & preference
    if not consumes_pulses:
        recommendations.append("Include thick moong, masoor, or toor dal, sprouted green gram, or khichdi daily for plant protein.")
    if not consumes_greens:
        recommendations.append("Add locally available greens (palak, drumstick/moringa leaves, bathua, or saag) into dal, paratha, or khichdi 3–4 times weekly.")
    if not consumes_millets:
        recommendations.append("Introduce iron- and calcium-rich millets such as ragi (finger millet) porridge, jowar/bajra roti, or ragi-jaggery malt.")
    if not consumes_milk_curd and not avoid_dairy:
        recommendations.append("Provide a glass of milk, homemade curd/lassi, or paneer daily for calcium and high-quality protein.")
    elif avoid_dairy:
        recommendations.append("Because dairy allergy/intolerance is noted, use ragi, sesame (til), fortified soy/pulse preparations, and leafy greens for calcium.")
    if not consumes_fruits:
        recommendations.append("Offer affordable seasonal Vitamin-C-rich fruits (guava, amla, papaya, orange, banana) between meals.")
    if not consumes_eggs and not avoid_eggs:
        recommendations.append("Where culturally and individually acceptable, include boiled egg 3–4 times per week (aligned with Anganwadi/Mid-Day Meal egg provision).")
    if not avoid_nuts:
        recommendations.append("Add roasted groundnuts (peanuts), groundnut chikki, or sesame-jaggery chikki as calorie-and-protein-dense snacks.")
    else:
        recommendations.append("Nut allergy noted: avoid groundnuts/tree nuts and substitute roasted Bengal gram (sattu) or pumpkin/sunflower seeds.")

    if not recommendations:
        recommendations.append("Maintain current diverse meal pattern combining cereals/millets, pulses, seasonal greens, fruits, and safe protein sources.")

    # Age-appropriate education points (no prescriptions or supplements)
    if age_months < 24:
        education_points.extend([
            "For children 6–23 months, prepare thick, mashed, energy-dense complementary foods rather than watery gruels.",
            "Continue breastfeeding alongside 3–4 complementary meals and healthy snacks as per ICDS/WHO IYCF guidance.",
            "Wash hands with soap before preparing meals and feeding the child.",
        ])
    elif age_months < 60:
        education_points.extend([
            "Ensure children aged 2–5 years receive full Anganwadi Take-Home Ration / Hot Cooked Meal plus 3 home meals and 2 nutritious snacks.",
            "Combine cereals with pulses (e.g., rice + dal or millet + chana) at the same meal to improve protein quality.",
            "Avoid packaged sugary snacks and tea/coffee with meals, which reduce iron absorption.",
        ])
    else:
        education_points.extend([
            "School-age children need a balanced breakfast before school and full participation in Mid-Day Meal (PM POSHAN) servings.",
            "Include iron-rich greens, millets, pulses, and seasonal Vitamin-C fruits daily to support cognitive focus and growth spurts.",
            "Ensure safe drinking water and regular physical activity.",
        ])

    if dietary_notes:
        education_points.append(f"Caregiver/worker note considered: {dietary_notes}")

    if severity_points >= 3:
        risk_level = "high"
    elif severity_points >= 1:
        risk_level = "moderate"
    else:
        risk_level = "low"

    if not explanation_items:
        explanation_items.append({
            "rule_id": "ALL_CLEAR",
            "indicator": "Combined Growth & Dietary Profile",
            "input_used": f"Diversity {diversity_score}/6, {meals_per_day} meals/day, Z-scores within reference",
            "reference": "WHO Growth Standards & ICMR-NIN Dietary Guidance",
            "reason": "No undernutrition, anemia, or dietary diversity flags were triggered by current rules.",
            "next_step": "Continue routine periodic monitoring and balanced household diet.",
            "certainty": "Deterministic rule evaluation on available records",
        })

    return NutritionEngineResult(
        dietary_diversity_score=diversity_score,
        risk_level=risk_level,
        triggered_rules=triggered_rules,
        explanation_items=explanation_items,
        recommendations=recommendations,
        education_points=education_points,
        reference_sources=REFERENCE_SOURCES,
    )
