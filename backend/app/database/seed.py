from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.assessments.anemia_engine import evaluate_anemia_screening
from app.assessments.growth_engine import evaluate_growth_measurement
from app.assessments.mcp_engine import (
    CHILD_VACCINE_TEMPLATE,
    MOTHER_VACCINE_TEMPLATE,
    calculate_edd,
    evaluate_maternal_blood_test,
)
from app.assessments.nutrition_engine import evaluate_nutrition_intelligence
from app.core.security import hash_password
from app.models.models import (
    ActivityLog,
    Alert,
    AnemiaScreening,
    AnonymousDonation,
    Centre,
    Child,
    FollowUp,
    GrowthAssessment,
    GrowthMeasurement,
    Guardian,
    Institution,
    MaternalBloodTest,
    MCPCard,
    MCPCardRecord,
    MCPHealthCheckup,
    MCPVaccination,
    Notification,
    NutritionAssessment,
    Role,
    SyncQueueRecord,
    User,
    VaccinationRecord,
)
from app.services.alert_service import create_alert_if_needed


def seed_database(db: Session) -> dict[str, int]:
    """Seed fictional demo data across all modules if database has no users."""
    if db.query(User).count() > 0:
        return {
            "children": db.query(Child).count(),
            "measurements": db.query(GrowthMeasurement).count(),
            "users": db.query(User).count(),
        }

    today = date.today()

    # 1. Roles
    roles_data = [
        {
            "name": "administrator",
            "display_name": "Administrator",
            "description": "Full oversight across centres, users, analytics, reports, and demo reset.",
            "permissions": ["manage_users", "view_all_centres", "register_child", "record_growth", "record_nutrition", "record_anemia", "manage_followups", "export_reports", "reset_demo"],
        },
        {
            "name": "anganwadi_worker",
            "display_name": "Anganwadi Worker",
            "description": "Frontline ICDS worker managing assigned Anganwadi centre children, growth, nutrition, and follow-ups.",
            "permissions": ["register_child", "record_growth", "record_nutrition", "manage_followups", "export_reports"],
        },
        {
            "name": "school_staff",
            "display_name": "School Staff",
            "description": "School nodal teacher monitoring enrolled students, growth measurements, and routine follow-ups.",
            "permissions": ["register_child", "record_growth", "manage_followups", "export_reports"],
        },
        {
            "name": "healthcare_professional",
            "display_name": "Healthcare Professional",
            "description": "Medical officer / ANM reviewing flagged cases, recording hemoglobin screenings, and managing referrals.",
            "permissions": ["view_all_centres", "record_growth", "record_nutrition", "record_anemia", "manage_followups", "export_reports"],
        },
    ]
    role_map: dict[str, Role] = {}
    for r in roles_data:
        role = Role(**r)
        db.add(role)
        db.flush()
        role_map[r["name"]] = role

    # 2. Institutions & Centres (Fictional Odisha ICDS & School network)
    inst_icds = Institution(
        code="ICDS-KHD-01",
        name="Khordha Integrated Child Development Project",
        institution_type="anganwadi_project",
        district="Khordha",
        state="Odisha",
    )
    inst_school = Institution(
        code="EDU-KHD-02",
        name="Jatni Block School Health Cluster",
        institution_type="school",
        district="Khordha",
        state="Odisha",
    )
    inst_phc = Institution(
        code="PHC-CTK-01",
        name="Niali Community Health & RBSK Hub",
        institution_type="primary_health_centre",
        district="Cuttack",
        state="Odisha",
    )
    db.add_all([inst_icds, inst_school, inst_phc])
    db.flush()

    awc_balipatna = Centre(
        institution_id=inst_icds.id,
        code="AWC-BLP-04",
        name="Balipatna Anganwadi Centre-04",
        centre_type="anganwadi",
        village="Balipatna",
        block="Balipatna",
        district="Khordha",
        altitude_meters=42.0,
    )
    awc_niali = Centre(
        institution_id=inst_phc.id,
        code="AWC-NLI-09",
        name="Niali Anganwadi Centre-09",
        centre_type="anganwadi",
        village="Niali",
        block="Niali",
        district="Cuttack",
        altitude_meters=38.0,
    )
    sch_jatni = Centre(
        institution_id=inst_school.id,
        code="SCH-JTN-01",
        name="Jatni Govt. Upper Primary School",
        centre_type="school",
        village="Jatni",
        block="Jatni",
        district="Khordha",
        altitude_meters=52.0,
    )
    sch_pipili = Centre(
        institution_id=inst_school.id,
        code="SCH-PPL-03",
        name="Pipili Nodal High School",
        centre_type="school",
        village="Pipili",
        block="Pipili",
        district="Puri",
        altitude_meters=35.0,
    )
    db.add_all([awc_balipatna, awc_niali, sch_jatni, sch_pipili])
    db.flush()

    # 3. Demo Users
    u_admin = User(
        email="admin@poshanpulse.in",
        full_name="Subhashree Mohanty",
        password_hash=hash_password("Admin@Pulse2026"),
        role_id=role_map["administrator"].id,
        institution_id=inst_icds.id,
        centre_id=None,
        phone="+91-9000010001",
    )
    u_aww = User(
        email="ananya.aww@poshanpulse.in",
        full_name="Ananya Pradhan",
        password_hash=hash_password("Worker@Pulse2026"),
        role_id=role_map["anganwadi_worker"].id,
        institution_id=inst_icds.id,
        centre_id=awc_balipatna.id,
        phone="+91-9000010002",
    )
    u_school = User(
        email="rakesh.school@poshanpulse.in",
        full_name="Rakesh Kumar Nayak",
        password_hash=hash_password("School@Pulse2026"),
        role_id=role_map["school_staff"].id,
        institution_id=inst_school.id,
        centre_id=sch_jatni.id,
        phone="+91-9000010003",
    )
    u_health = User(
        email="dr.meera@poshanpulse.in",
        full_name="Dr. Meera Das",
        password_hash=hash_password("Health@Pulse2026"),
        role_id=role_map["healthcare_professional"].id,
        institution_id=inst_phc.id,
        centre_id=None,
        phone="+91-9000010004",
    )
    db.add_all([u_admin, u_aww, u_school, u_health])
    db.flush()

    # 4. 22 Fictional Child Profiles across 4 centres & all age bands
    # Each entry: (name, age_months_now, gender, centre, guardian_name, rel, diet_pref, allergies, profile_type, hb_val)
    # profile_type: 'normal', 'moderate_uw', 'severe_stunt', 'wasting_risk', 'overweight'
    fictional_children = [
        ("Aarav Behera", 16, "male", awc_balipatna, "Mamata Behera", "Mother", "eggetarian", "None reported", "normal", 11.4),
        ("Diya Swain", 19, "female", awc_balipatna, "Laxmi Swain", "Mother", "vegetarian", "None reported", "moderate_uw", 9.6),
        ("Kiran Sahoo", 14, "male", awc_balipatna, "Sujata Sahoo", "Mother", "non_vegetarian", "None reported", "severe_stunt", 8.8),
        ("Ankita Jena", 32, "female", awc_balipatna, "Pravasini Jena", "Mother", "vegetarian", "Peanut allergy", "normal", 11.8),
        ("Rohan Biswal", 41, "male", awc_balipatna, "Bijay Biswal", "Father", "eggetarian", "None reported", "wasting_risk", 10.2),
        ("Priyanshi Rout", 48, "female", awc_balipatna, "Kabita Rout", "Mother", "vegetarian", "None reported", "normal", 12.1),
        ("Smaran Patra", 54, "male", awc_balipatna, "Ramesh Patra", "Father", "non_vegetarian", "None reported", "moderate_uw", 10.6),

        ("Pihu Parida", 11, "female", awc_niali, "Sabita Parida", "Mother", "vegetarian", "None reported", "normal", 11.1),
        ("Yuvraj Barik", 22, "male", awc_niali, "Minati Barik", "Mother", "eggetarian", "None reported", "severe_stunt", 8.9),
        ("Tanvi Sethy", 36, "female", awc_niali, "Monalisa Sethy", "Mother", "vegetarian", "Lactose intolerance", "moderate_uw", 10.4),
        ("Aditya Lenka", 45, "male", awc_niali, "Santosh Lenka", "Father", "non_vegetarian", "None reported", "normal", 11.9),
        ("Niharika Mallick", 57, "female", awc_niali, "Rashmita Mallick", "Mother", "vegetarian", "None reported", "wasting_risk", 10.1),

        ("Subham Panda", 84, "male", sch_jatni, "Deepak Panda", "Father", "vegetarian", "None reported", "normal", 12.4),
        ("Sritam Tripathy", 96, "male", sch_jatni, "Smita Tripathy", "Mother", "eggetarian", "None reported", "moderate_uw", 10.8),
        ("Ipsita Mishra", 108, "female", sch_jatni, "Sangita Mishra", "Mother", "vegetarian", "None reported", "normal", 12.0),
        ("Omm Prakash Kar", 116, "male", sch_jatni, "Prakash Kar", "Father", "non_vegetarian", "None reported", "severe_stunt", 9.8),
        ("Ritika Dash", 132, "female", sch_jatni, "Annapurna Dash", "Mother", "vegetarian", "None reported", "normal", 12.3),
        ("Bikash Nayak", 148, "male", sch_jatni, "Gopinath Nayak", "Father", "non_vegetarian", "None reported", "overweight", 13.1),

        ("Sneha Maharana", 88, "female", sch_pipili, "Harapriya Maharana", "Mother", "vegetarian", "None reported", "normal", 11.9),
        ("Debasis Samal", 105, "male", sch_pipili, "Kishore Samal", "Father", "eggetarian", "None reported", "moderate_uw", 10.9),
        ("Ashrita Bhoi", 126, "female", sch_pipili, "Manjulata Bhoi", "Mother", "vegetarian", "None reported", "wasting_risk", 10.3),
        ("Satyajit Khatua", 156, "male", sch_pipili, "Narendra Khatua", "Father", "non_vegetarian", "None reported", "normal", 12.8),
    ]

    # Realistic anthropometric baselines around WHO median, adjusted by profile_type
    def _synth_measurements_for_age(age_m: int, gender: str, ptype: str) -> tuple[float, float]:
        # Approximate realistic baseline height/weight near WHO curves, then exact WHO Z-score is computed by pygrowthstandards!
        if age_m <= 24:
            base_h = 62.0 + age_m * 1.1
            base_w = 5.5 + age_m * 0.27
        elif age_m <= 60:
            base_h = 86.0 + (age_m - 24) * 0.65
            base_w = 11.8 + (age_m - 24) * 0.17
        else:
            base_h = 110.0 + (age_m - 60) * 0.48
            base_w = 18.2 + (age_m - 60) * 0.25
        if gender == "female":
            base_h -= 1.0
            base_w -= 0.4

        if ptype == "moderate_uw":
            return round(base_h - 3.5, 1), round(base_w * 0.80, 1)
        if ptype == "severe_stunt":
            return round(base_h * 0.87, 1), round(base_w * 0.72, 1)
        if ptype == "wasting_risk":
            return round(base_h + 0.5, 1), round(base_w * 0.77, 1)
        if ptype == "overweight":
            return round(base_h + 1.0, 1), round(base_w * 1.32, 1)
        return round(base_h, 1), round(base_w, 1)

    for idx, (name, age_m_now, gender, centre, g_name, g_rel, diet_pref, allergies, ptype, hb_val) in enumerate(fictional_children, start=1):
        dob = today - timedelta(days=int(round(age_m_now * 30.4375)))
        reg_date = today - timedelta(days=150)

        guardian = Guardian(
            full_name=g_name,
            relationship_to_child=g_rel,
            phone=f"+91-900002{idx:04d}",
            village=centre.village,
            district=centre.district,
        )
        db.add(guardian)
        db.flush()

        child = Child(
            child_uid=f"PP-{today.year}-{idx:04d}",
            full_name=name,
            date_of_birth=dob,
            gender=gender,
            guardian_id=guardian.id,
            centre_id=centre.id,
            institution_id=centre.institution_id,
            village=centre.village,
            district=centre.district,
            registration_date=reg_date,
            consent_given=True,
            consent_recorded_by=u_aww.full_name if centre.centre_type == "anganwadi" else u_school.full_name,
            dietary_preference=diet_pref,
            food_allergies=allergies,
            initial_notes="Fictional hackathon demonstration record.",
            monitoring_status="active",
            created_by=u_aww.id if centre.centre_type == "anganwadi" else u_school.id,
        )
        db.add(child)
        db.flush()

        # Create 4 historical measurements (4 months ago, 3m ago, 1.5m ago, and recent this month)
        offsets_days = [125, 85, 42, 5] if idx % 5 != 0 else [125, 85, 42]  # leave a few due this month
        latest_ga_dict = None
        latest_ga_obj = None

        for step_i, days_ago in enumerate(offsets_days):
            m_date = today - timedelta(days=days_ago)
            age_at_m = max(3, int(round((m_date - dob).days / 30.4375)))
            h_cm, w_kg = _synth_measurements_for_age(age_at_m, gender, ptype)
            # Slight natural progression across visits
            if ptype in ("moderate_uw", "wasting_risk") and step_i == len(offsets_days) - 1:
                w_kg = round(w_kg + 0.2, 1)

            age_days_m = (m_date - dob).days
            method = "recumbent_length" if age_days_m < 731 else "standing_height"
            calc = evaluate_growth_measurement(
                dob=dob,
                measurement_date=m_date,
                gender=gender,
                height_cm=h_cm,
                weight_kg=w_kg,
                measurement_method=method,
            )

            recorder = u_aww if centre.centre_type == "anganwadi" else u_school
            meas = GrowthMeasurement(
                child_id=child.id,
                measurement_date=m_date,
                age_months=calc.age_months,
                height_cm=h_cm,
                weight_kg=w_kg,
                measurement_method=method,
                measurement_context="routine_monthly" if step_i < 3 else "follow_up",
                recorded_by_user_id=recorder.id,
            )
            db.add(meas)
            db.flush()

            ga = GrowthAssessment(
                measurement_id=meas.id,
                child_id=child.id,
                assessment_date=m_date,
                reference_standard=calc.reference_standard,
                waz=calc.waz,
                haz=calc.haz,
                whz=calc.whz,
                baz=calc.baz,
                waz_status=calc.waz_status,
                haz_status=calc.haz_status,
                whz_status=calc.whz_status,
                baz_status=calc.baz_status,
                overall_status=calc.overall_status,
                calculation_notes=calc.calculation_notes,
                explanation=calc.explanation,
                recommended_action=calc.recommended_action,
                disclaimer=calc.disclaimer,
            )
            db.add(ga)
            db.flush()
            latest_ga_obj = ga
            latest_ga_dict = {
                "waz": ga.waz,
                "haz": ga.haz,
                "whz": ga.whz,
                "baz": ga.baz,
                "reference_standard": ga.reference_standard,
            }

        # Anemia screening for 18 of 22 children
        latest_hb_dict = None
        if idx <= 19:
            s_date = today - timedelta(days=10 + (idx % 12))
            s_age_m = round((s_date - dob).days / 30.4375, 1)
            hb_eval = evaluate_anemia_screening(
                age_months=s_age_m,
                gender=gender,
                hemoglobin_value=hb_val,
                unit="g/dL",
                altitude_meters=centre.altitude_meters,
            )
            screening = AnemiaScreening(
                child_id=child.id,
                screening_date=s_date,
                hemoglobin_value=hb_val,
                unit="g/dL",
                normalized_hb_g_dl=hb_eval.normalized_hb_g_dl,
                altitude_meters=centre.altitude_meters,
                altitude_adjusted_hb_g_dl=hb_eval.altitude_adjusted_hb_g_dl,
                testing_method="digital_hemoglobinometer" if idx % 2 == 0 else "hemocue",
                threshold_used=hb_eval.threshold_used,
                reference_standard=hb_eval.reference_standard,
                screening_status=hb_eval.screening_status,
                verification_status="verified_by_clinician",
                recommended_follow_up=hb_eval.recommended_follow_up,
                notes="Routine RBSK / centre hemoglobin screening.",
                recorded_by_user_id=u_health.id,
            )
            db.add(screening)
            db.flush()
            latest_hb_dict = {
                "screening_status": screening.screening_status,
                "altitude_adjusted_hb_g_dl": screening.altitude_adjusted_hb_g_dl,
                "threshold_used": screening.threshold_used,
            }

        # Nutrition intelligence assessment for 19 of 22 children (leave 3 pending so Pending Assessments KPI is realistic)
        if idx <= 19:
            is_risk = ptype != "normal"
            nut_res = evaluate_nutrition_intelligence(
                age_months=float(age_m_now),
                dietary_preference=diet_pref,
                food_allergies=allergies,
                meals_per_day=2 if ptype in ("severe_stunt", "wasting_risk") else (3 if is_risk else 4),
                consumes_pulses=True,
                consumes_greens=not is_risk,
                consumes_milk_curd=(not is_risk) and ("lactose" not in allergies.lower()),
                consumes_fruits=not is_risk,
                consumes_eggs=(diet_pref != "vegetarian" and not is_risk),
                consumes_millets=(idx % 3 == 0),
                latest_growth=latest_ga_dict,
                latest_anemia=latest_hb_dict,
                dietary_notes="Assessed during monthly Poshan Pakhwada review." if is_risk else "",
            )
            na = NutritionAssessment(
                child_id=child.id,
                growth_assessment_id=latest_ga_obj.id if latest_ga_obj else None,
                assessment_date=today - timedelta(days=4),
                dietary_diversity_score=nut_res.dietary_diversity_score,
                meals_per_day=2 if ptype in ("severe_stunt", "wasting_risk") else (3 if is_risk else 4),
                consumes_pulses=True,
                consumes_greens=not is_risk,
                consumes_milk_curd=(not is_risk) and ("lactose" not in allergies.lower()),
                consumes_fruits=not is_risk,
                consumes_eggs=(diet_pref != "vegetarian" and not is_risk),
                consumes_millets=(idx % 3 == 0),
                dietary_notes="Assessed during monthly centre check-in.",
                risk_level=nut_res.risk_level,
                triggered_rules=nut_res.triggered_rules,
                explanation_items=nut_res.explanation_items,
                recommendations=nut_res.recommendations,
                education_points=nut_res.education_points,
                reference_sources=nut_res.reference_sources,
                assessed_by_user_id=u_aww.id if centre.centre_type == "anganwadi" else u_health.id,
            )
            db.add(na)
            db.flush()

        # Generate alerts & realistic follow-ups across all 5 statuses
        if latest_ga_obj and latest_ga_obj.overall_status in ("severe_concern", "moderate_concern"):
            prio = "high" if latest_ga_obj.overall_status == "severe_concern" else "medium"
            alert = create_alert_if_needed(
                db,
                child=child,
                category="growth_assessment_required",
                priority=prio,
                title="Severe Growth Indicator Flagged" if prio == "high" else "Growth Monitoring Flag",
                reason=latest_ga_obj.explanation,
                rule_reference=latest_ga_obj.reference_standard,
                recommended_action=latest_ga_obj.recommended_action,
                source_type="growth_assessment",
                source_id=latest_ga_obj.id,
                assigned_to_user_id=u_health.id if prio == "high" else (u_aww.id if centre.centre_type == "anganwadi" else u_school.id),
            )
            # Create varied follow-up statuses
            status_cycle = ["scheduled", "in_progress", "pending", "completed", "referred"]
            fu_status = status_cycle[idx % len(status_cycle)]
            sched = today - timedelta(days=2) if fu_status == "pending" else today + timedelta(days=(idx % 6) + 1)
            fu = FollowUp(
                child_id=child.id,
                alert_id=alert.id,
                assigned_to_user_id=u_aww.id if centre.centre_type == "anganwadi" else u_school.id,
                scheduled_date=sched,
                status=fu_status,
                priority=prio,
                action_plan=latest_ga_obj.recommended_action,
                notes="Home visit & caregiver diet counselling initiated." if fu_status != "pending" else "Awaiting scheduled home visit.",
                outcome="Caregiver counselled on ragi-dal-greens meals; repeat weight scheduled." if fu_status == "completed" else "",
                history=[{"timestamp": today.isoformat(), "actor": u_health.full_name, "event": f"Seeded status: {fu_status}", "status": fu_status}],
            )
            db.add(fu)
            if fu_status in ("completed", "referred"):
                alert.status = "resolved"
                child.monitoring_status = "active"
            else:
                child.monitoring_status = "under_follow_up"

        if latest_hb_dict and latest_hb_dict["screening_status"] != "within_reference":
            prio = "high" if latest_hb_dict["screening_status"] in ("severe_concern", "moderate_concern") else "medium"
            create_alert_if_needed(
                db,
                child=child,
                category="screening_result_requiring_review",
                priority=prio,
                title="Hemoglobin Screening Requires Review",
                reason=f"Adjusted Hb {latest_hb_dict['altitude_adjusted_hb_g_dl']} g/dL below WHO 2024 cutoff.",
                rule_reference="WHO 2024 Haemoglobin Cutoffs",
                recommended_action="Medical officer review and confirmatory lab check; promote iron + Vitamin C foods.",
                source_type="anemia_screening",
                source_id=idx,
                assigned_to_user_id=u_health.id,
            )

        db.add(
            ActivityLog(
                actor_user_id=u_aww.id if centre.centre_type == "anganwadi" else u_school.id,
                child_id=child.id,
                action="CHILD_REGISTERED",
                entity_type="child",
                entity_id=child.id,
                details={"child_uid": child.child_uid, "centre": centre.name},
            )
        )

    db.commit()

    # =========================================================================
    # PHASE 2 — Enhanced seed: 13 additional children + richer data
    # Guard: only run if we have fewer than 35 children in the DB.
    # =========================================================================
    if db.query(Child).count() < 35:
        # Need to reload user / centre references that were flushed above
        # (they already have IDs because the first commit happened above).

        # -- 13 new fictional children --
        # Format: (name, age_months_now, gender, centre, guardian_name, g_rel,
        #          diet_pref, allergies, profile_type, hb_val)
        # profile_type: 'normal','moderate_uw','severe_stunt','wasting_risk','overweight'
        new_children = [
            # --- Newborns / very young infants (3-6 months) ---
            ("Tanishka Behera",   4,  "female", awc_balipatna, "Sunita Behera",    "Mother", "vegetarian",    "None reported",        "normal",       14.2),
            ("Omkar Sahu",        5,  "male",   awc_niali,     "Basanti Sahu",     "Mother", "vegetarian",    "None reported",        "moderate_uw",   9.8),
            # --- Toddlers (12-24 months) ---
            ("Lipsa Mohapatra",  13,  "female", awc_balipatna, "Priyanka Mohapatra","Mother","eggetarian",   "None reported",        "severe_stunt",  8.5),
            ("Bibhuti Panigrahi",20,  "male",   awc_niali,     "Manorama Panigrahi","Mother","non_vegetarian","None reported",       "wasting_risk",  9.2),
            ("Sanjukta Das",     24,  "female", awc_balipatna, "Jyotsna Das",      "Mother", "vegetarian",    "Lactose intolerance",  "normal",       11.6),
            # --- Preschoolers (3-5 years) ---
            ("Rudra Pradhan",    38,  "male",   awc_niali,     "Jagannath Pradhan","Father", "eggetarian",   "None reported",        "moderate_uw",   9.9),
            ("Mitalee Sethi",    43,  "female", awc_balipatna, "Kasturi Sethi",    "Mother", "vegetarian",    "None reported",        "normal",       12.0),
            ("Yashashwi Barik",  52,  "male",   awc_niali,     "Pradeep Barik",    "Father", "non_vegetarian","None reported",        "overweight",   13.4),
            # --- School-age (6-12 years) ---
            ("Supriya Jena",     78,  "female", sch_jatni,     "Debasish Jena",    "Father", "vegetarian",    "None reported",        "normal",       11.5),
            ("Prakash Rout",     90,  "male",   sch_pipili,    "Nilamani Rout",    "Father", "non_vegetarian","None reported",        "severe_stunt",  9.5),
            ("Srishti Panda",   102,  "female", sch_jatni,     "Laxmidhar Panda",  "Father", "eggetarian",   "None reported",        "moderate_uw",  10.0),
            ("Abhijit Mohanty", 120,  "male",   sch_pipili,    "Sudhir Mohanty",   "Father", "non_vegetarian","None reported",        "wasting_risk",  9.7),
            ("Rishika Sahoo",   144,  "female", sch_jatni,     "Rasmita Sahoo",    "Mother", "vegetarian",    "None reported",        "normal",       11.8),
        ]

        existing_count = db.query(Child).count()

        for n_idx, (name, age_m_now, gender, centre, g_name, g_rel, diet_pref, allergies, ptype, hb_val) in enumerate(new_children, start=existing_count + 1):
            dob = today - timedelta(days=int(round(age_m_now * 30.4375)))
            reg_date = today - timedelta(days=200)

            guardian = Guardian(
                full_name=g_name,
                relationship_to_child=g_rel,
                phone=f"+91-900003{n_idx:04d}",
                village=centre.village,
                district=centre.district,
            )
            db.add(guardian)
            db.flush()

            child = Child(
                child_uid=f"PP-{today.year}-{n_idx:04d}",
                full_name=name,
                date_of_birth=dob,
                gender=gender,
                guardian_id=guardian.id,
                centre_id=centre.id,
                institution_id=centre.institution_id,
                village=centre.village,
                district=centre.district,
                registration_date=reg_date,
                consent_given=True,
                consent_recorded_by=u_aww.full_name if centre.centre_type == "anganwadi" else u_school.full_name,
                dietary_preference=diet_pref,
                food_allergies=allergies,
                initial_notes="Enhanced demo — Phase 2 fictional record for hackathon.",
                monitoring_status="active",
                created_by=u_aww.id if centre.centre_type == "anganwadi" else u_school.id,
            )
            db.add(child)
            db.flush()

            # --- Richer growth history: 8-12 monthly measurements ---
            # Vary the measurement count per child so data looks organic
            if ptype == "normal":
                n_visits = 10
            elif ptype in ("moderate_uw", "overweight"):
                n_visits = 9
            elif ptype == "severe_stunt":
                n_visits = 12   # More data points for high-risk children
            else:  # wasting_risk
                n_visits = 8

            # Clamp visit count so we don't go beyond the child's age in months
            n_visits = min(n_visits, max(2, age_m_now - 1))

            # Spread visits evenly across the last n_visits months
            visit_days_ago = [int(round((n_visits - i) * 30.5)) for i in range(n_visits)]

            latest_ga_dict = None
            latest_ga_obj = None

            for step_i, days_ago in enumerate(visit_days_ago):
                m_date = today - timedelta(days=days_ago)
                age_at_m = max(1, int(round((m_date - dob).days / 30.4375)))

                h_cm, w_kg = _synth_measurements_for_age(age_at_m, gender, ptype)

                # Trajectory logic
                if ptype in ("moderate_uw", "wasting_risk"):
                    # Improving trajectory — small weight gain each visit
                    w_kg = round(w_kg + step_i * 0.08, 1)
                elif ptype == "severe_stunt":
                    # Plateau / stagnation — height barely changes, slight wt gain
                    h_cm = round(h_cm + step_i * 0.1, 1)
                    w_kg = round(w_kg + step_i * 0.05, 1)
                elif ptype == "overweight":
                    # Gradual weight increase
                    w_kg = round(w_kg + step_i * 0.12, 1)
                else:
                    # Normal healthy growth
                    h_cm = round(h_cm + step_i * 0.3, 1)
                    w_kg = round(w_kg + step_i * 0.1, 1)

                age_days_m = (m_date - dob).days
                # Use recumbent_length under 2 years, standing_height thereafter
                method = "recumbent_length" if age_days_m < 731 else "standing_height"

                calc = evaluate_growth_measurement(
                    dob=dob,
                    measurement_date=m_date,
                    gender=gender,
                    height_cm=h_cm,
                    weight_kg=w_kg,
                    measurement_method=method,
                )

                recorder = u_aww if centre.centre_type == "anganwadi" else u_school
                ctx = "routine_monthly" if step_i < n_visits - 2 else ("follow_up" if step_i == n_visits - 2 else "special_camp")
                meas = GrowthMeasurement(
                    child_id=child.id,
                    measurement_date=m_date,
                    age_months=calc.age_months,
                    height_cm=h_cm,
                    weight_kg=w_kg,
                    measurement_method=method,
                    measurement_context=ctx,
                    recorded_by_user_id=recorder.id,
                )
                db.add(meas)
                db.flush()

                ga = GrowthAssessment(
                    measurement_id=meas.id,
                    child_id=child.id,
                    assessment_date=m_date,
                    reference_standard=calc.reference_standard,
                    waz=calc.waz,
                    haz=calc.haz,
                    whz=calc.whz,
                    baz=calc.baz,
                    waz_status=calc.waz_status,
                    haz_status=calc.haz_status,
                    whz_status=calc.whz_status,
                    baz_status=calc.baz_status,
                    overall_status=calc.overall_status,
                    calculation_notes=calc.calculation_notes,
                    explanation=calc.explanation,
                    recommended_action=calc.recommended_action,
                    disclaimer=calc.disclaimer,
                )
                db.add(ga)
                db.flush()
                latest_ga_obj = ga
                latest_ga_dict = {
                    "waz": ga.waz,
                    "haz": ga.haz,
                    "whz": ga.whz,
                    "baz": ga.baz,
                    "reference_standard": ga.reference_standard,
                }

            # --- Anemia screenings (all 13 new children get screened) ---
            latest_hb_dict = None
            # For school-age girls add an additional historical screening
            extra_screening_dates = []
            if age_m_now >= 72 and gender == "female":
                extra_screening_dates = [today - timedelta(days=90)]

            all_screening_dates = extra_screening_dates + [today - timedelta(days=8 + (n_idx % 15))]

            for sc_date in all_screening_dates:
                sc_age_m = round((sc_date - dob).days / 30.4375, 1)
                # Slight improvement in Hb on second screening for realism
                sc_hb = hb_val if sc_date == all_screening_dates[-1] else round(hb_val - 0.3, 1)
                sc_hb = max(sc_hb, 6.0)  # floor

                hb_eval = evaluate_anemia_screening(
                    age_months=sc_age_m,
                    gender=gender,
                    hemoglobin_value=sc_hb,
                    unit="g/dL",
                    altitude_meters=centre.altitude_meters,
                )
                screening = AnemiaScreening(
                    child_id=child.id,
                    screening_date=sc_date,
                    hemoglobin_value=sc_hb,
                    unit="g/dL",
                    normalized_hb_g_dl=hb_eval.normalized_hb_g_dl,
                    altitude_meters=centre.altitude_meters,
                    altitude_adjusted_hb_g_dl=hb_eval.altitude_adjusted_hb_g_dl,
                    testing_method="hemocue" if n_idx % 2 == 0 else "digital_hemoglobinometer",
                    threshold_used=hb_eval.threshold_used,
                    reference_standard=hb_eval.reference_standard,
                    screening_status=hb_eval.screening_status,
                    verification_status="verified_by_clinician",
                    recommended_follow_up=hb_eval.recommended_follow_up,
                    notes="Routine RBSK / Anemia Mukt Bharat camp screening.",
                    recorded_by_user_id=u_health.id,
                )
                db.add(screening)
                db.flush()
                # Keep latest for downstream use
                if sc_date == all_screening_dates[-1]:
                    latest_hb_dict = {
                        "screening_status": screening.screening_status,
                        "altitude_adjusted_hb_g_dl": screening.altitude_adjusted_hb_g_dl,
                        "threshold_used": screening.threshold_used,
                    }

            # --- Nutrition assessments (all 13 new children) ---
            is_risk = ptype != "normal"
            nut_res = evaluate_nutrition_intelligence(
                age_months=float(age_m_now),
                dietary_preference=diet_pref,
                food_allergies=allergies,
                meals_per_day=2 if ptype in ("severe_stunt", "wasting_risk") else (3 if is_risk else 4),
                consumes_pulses=True,
                consumes_greens=not is_risk,
                consumes_milk_curd=(not is_risk) and ("lactose" not in allergies.lower()),
                consumes_fruits=not is_risk,
                consumes_eggs=(diet_pref != "vegetarian" and not is_risk),
                consumes_millets=(n_idx % 3 == 0),
                latest_growth=latest_ga_dict,
                latest_anemia=latest_hb_dict,
                dietary_notes="Poshan Pakhwada Phase 2 review — enhanced demo." if is_risk else "",
            )
            na = NutritionAssessment(
                child_id=child.id,
                growth_assessment_id=latest_ga_obj.id if latest_ga_obj else None,
                assessment_date=today - timedelta(days=3),
                dietary_diversity_score=nut_res.dietary_diversity_score,
                meals_per_day=2 if ptype in ("severe_stunt", "wasting_risk") else (3 if is_risk else 4),
                consumes_pulses=True,
                consumes_greens=not is_risk,
                consumes_milk_curd=(not is_risk) and ("lactose" not in allergies.lower()),
                consumes_fruits=not is_risk,
                consumes_eggs=(diet_pref != "vegetarian" and not is_risk),
                consumes_millets=(n_idx % 3 == 0),
                dietary_notes="Phase 2 enhanced demo assessment.",
                risk_level=nut_res.risk_level,
                triggered_rules=nut_res.triggered_rules,
                explanation_items=nut_res.explanation_items,
                recommendations=nut_res.recommendations,
                education_points=nut_res.education_points,
                reference_sources=nut_res.reference_sources,
                assessed_by_user_id=u_aww.id if centre.centre_type == "anganwadi" else u_health.id,
            )
            db.add(na)
            db.flush()

            # --- Alerts + follow-ups for at-risk children ---
            if latest_ga_obj and latest_ga_obj.overall_status in ("severe_concern", "moderate_concern"):
                prio = "high" if latest_ga_obj.overall_status == "severe_concern" else "medium"
                alert = create_alert_if_needed(
                    db,
                    child=child,
                    category="growth_assessment_required",
                    priority=prio,
                    title="Severe Growth Indicator Flagged" if prio == "high" else "Growth Monitoring Flag",
                    reason=latest_ga_obj.explanation,
                    rule_reference=latest_ga_obj.reference_standard,
                    recommended_action=latest_ga_obj.recommended_action,
                    source_type="growth_assessment",
                    source_id=latest_ga_obj.id,
                    assigned_to_user_id=u_health.id if prio == "high" else (u_aww.id if centre.centre_type == "anganwadi" else u_school.id),
                )
                fu_statuses = ["scheduled", "in_progress", "pending", "completed", "referred"]
                fu_status = fu_statuses[n_idx % len(fu_statuses)]
                sched = today - timedelta(days=2) if fu_status == "pending" else today + timedelta(days=(n_idx % 7) + 1)
                fu = FollowUp(
                    child_id=child.id,
                    alert_id=alert.id,
                    assigned_to_user_id=u_aww.id if centre.centre_type == "anganwadi" else u_school.id,
                    scheduled_date=sched,
                    status=fu_status,
                    priority=prio,
                    action_plan=latest_ga_obj.recommended_action,
                    notes="Home visit & caregiver counselling initiated." if fu_status != "pending" else "Awaiting scheduled home visit.",
                    outcome="Caregiver counselled on ragi-dal diet; repeat weight scheduled." if fu_status == "completed" else "",
                    history=[{"timestamp": today.isoformat(), "actor": u_health.full_name, "event": f"Phase 2 seeded status: {fu_status}", "status": fu_status}],
                )
                db.add(fu)
                if fu_status in ("completed", "referred"):
                    alert.status = "resolved"
                    child.monitoring_status = "active"
                else:
                    child.monitoring_status = "under_follow_up"

            if latest_hb_dict and latest_hb_dict["screening_status"] != "within_reference":
                prio = "high" if latest_hb_dict["screening_status"] in ("severe_concern", "moderate_concern") else "medium"
                create_alert_if_needed(
                    db,
                    child=child,
                    category="screening_result_requiring_review",
                    priority=prio,
                    title="Hemoglobin Screening Requires Review",
                    reason=f"Adjusted Hb {latest_hb_dict['altitude_adjusted_hb_g_dl']} g/dL below WHO 2024 cutoff.",
                    rule_reference="WHO 2024 Haemoglobin Cutoffs",
                    recommended_action="Medical officer review and confirmatory lab check; promote iron + Vitamin C foods.",
                    source_type="anemia_screening",
                    source_id=n_idx,
                    assigned_to_user_id=u_health.id,
                )

            # --- Richer Activity Log entries ---
            recorder_id = u_aww.id if centre.centre_type == "anganwadi" else u_school.id

            # Child registration event
            db.add(ActivityLog(
                actor_user_id=recorder_id,
                child_id=child.id,
                action="CHILD_REGISTERED",
                entity_type="child",
                entity_id=child.id,
                details={"child_uid": child.child_uid, "centre": centre.name, "phase": "enhanced_demo"},
            ))

            # Home visit event (5-7 weeks ago)
            db.add(ActivityLog(
                actor_user_id=recorder_id,
                child_id=child.id,
                action="HOME_VISIT_CONDUCTED",
                entity_type="child",
                entity_id=child.id,
                details={
                    "visit_date": (today - timedelta(days=38 + n_idx % 10)).isoformat(),
                    "findings": "Child present; diet counselling provided to caregiver.",
                    "conducted_by": u_aww.full_name if centre.centre_type == "anganwadi" else u_school.full_name,
                },
            ))

            # Parent counselling session (3 weeks ago)
            db.add(ActivityLog(
                actor_user_id=recorder_id,
                child_id=child.id,
                action="PARENT_COUNSELLING_SESSION",
                entity_type="child",
                entity_id=child.id,
                details={
                    "session_date": (today - timedelta(days=21)).isoformat(),
                    "topics_covered": ["Dietary diversity", "Breastfeeding practices", "Handwashing & hygiene"],
                    "attendees": [g_name],
                },
            ))

            # THR distribution event for high-risk / anganwadi children
            if centre.centre_type == "anganwadi" or ptype in ("severe_stunt", "wasting_risk", "moderate_uw"):
                db.add(ActivityLog(
                    actor_user_id=u_aww.id,
                    child_id=child.id,
                    action="THR_DISTRIBUTION",
                    entity_type="child",
                    entity_id=child.id,
                    details={
                        "distribution_date": (today - timedelta(days=14)).isoformat(),
                        "ration_type": "Fortified Take-Home Ration (THR) — Ragi Ladoo + Groundnut Chikki",
                        "quantity_kg": 3.0,
                        "received_by": g_name,
                    },
                ))

            # PHC referral for severe / high-risk cases
            if ptype == "severe_stunt" or (latest_hb_dict and latest_hb_dict["screening_status"] in ("severe_concern", "moderate_concern")):
                db.add(ActivityLog(
                    actor_user_id=u_health.id,
                    child_id=child.id,
                    action="PHC_REFERRAL_ISSUED",
                    entity_type="child",
                    entity_id=child.id,
                    details={
                        "referral_date": (today - timedelta(days=10)).isoformat(),
                        "referred_to": "Niali Community Health & RBSK Hub",
                        "reason": "Severe stunting / low haemoglobin requiring clinical review",
                        "referred_by": u_health.full_name,
                        "status": "pending_visit",
                    },
                ))

        db.commit()

    # Seed sample Mother & Child Protection (MCP) Cards if none exist
    if db.query(MCPCard).count() == 0:
        awc_children = (
            db.query(Child)
            .join(Centre)
            .filter(Centre.centre_type == "anganwadi")
            .order_by(Child.id.asc())
            .all()
        )
        sample_cards = []
        if len(awc_children) >= 1:
            c1 = awc_children[0]
            lmp1 = c1.date_of_birth - timedelta(days=275)
            card1 = MCPCard(
                mcp_uid="MCP-2026-0001",
                centre_id=c1.centre_id,
                child_id=c1.id,
                mother_name=f"Mamata {c1.full_name.split()[-1]}",
                mother_age=26,
                mother_phone=c1.guardian.phone if c1.guardian else "+91-9437100101",
                blood_group="B+",
                mother_height_cm=155.0,
                pre_pregnancy_weight_kg=51.0,
                lmp_date=lmp1,
                edd_date=calculate_edd(lmp1),
                gravida=2,
                parity=1,
                miscarriages=0,
                previous_children_count=1,
                previous_children=[
                    {"name": "Ananya Pradhan", "age_or_dob": "5 years", "gender": "female", "living_status": "living", "notes": "Healthy"}
                ],
                pregnancy_status="delivered",
                high_risk_notes="Low hemoglobin managed with iron medication during pregnancy.",
                has_low_hemoglobin=True,
                has_bone_problem=False,
                iron_medication_provided=True,
                calcium_medication_provided=False,
                breastfed_within_1hr=True,
                exclusive_breastfeeding_months=6,
                complementary_feeding_started=True,
                vitamin_a_doses_given=3,
                ifa_syrup_active=True,
                nutrition_notes="Receiving THR ragi mix + home dal/greens.",
                created_by_user_id=u_aww.id,
            )
            sample_cards.append((card1, c1, True))

        if len(awc_children) >= 2:
            c2 = awc_children[1]
            lmp2 = c2.date_of_birth - timedelta(days=280)
            card2 = MCPCard(
                mcp_uid="MCP-2026-0002",
                centre_id=c2.centre_id,
                child_id=c2.id,
                mother_name=f"Sujata {c2.full_name.split()[-1]}",
                mother_age=28,
                mother_phone=c2.guardian.phone if c2.guardian else "+91-9437100202",
                blood_group="O+",
                mother_height_cm=152.0,
                pre_pregnancy_weight_kg=54.0,
                lmp_date=lmp2,
                edd_date=calculate_edd(lmp2),
                gravida=3,
                parity=2,
                miscarriages=1,
                previous_children_count=2,
                previous_children=[
                    {"name": "Rohan Behera", "age_or_dob": "6 years", "gender": "male", "living_status": "living", "notes": ""},
                    {"name": "Riya Behera", "age_or_dob": "4 years", "gender": "female", "living_status": "living", "notes": ""}
                ],
                pregnancy_status="delivered",
                high_risk_notes="2hr OGTT elevated (152 mg/dL) in trimester 2; calcium medication provided for joint pain.",
                has_low_hemoglobin=False,
                has_bone_problem=True,
                iron_medication_provided=False,
                calcium_medication_provided=True,
                breastfed_within_1hr=True,
                exclusive_breastfeeding_months=5,
                complementary_feeding_started=True,
                vitamin_a_doses_given=2,
                ifa_syrup_active=False,
                nutrition_notes="Counselling given on frequent protein-rich complementary meals.",
                created_by_user_id=u_aww.id,
            )
            sample_cards.append((card2, c2, True))

        # Two early-pregnancy mother registrations (pre-birth MCP tracking)
        lmp3 = today - timedelta(days=95)
        card3 = MCPCard(
            mcp_uid="MCP-2026-0003",
            centre_id=awc_balipatna.id,
            child_id=None,
            mother_name="Priyanka Nayak",
            mother_age=23,
            mother_phone="+91-9437100303",
            blood_group="A+",
            mother_height_cm=156.5,
            pre_pregnancy_weight_kg=49.5,
            lmp_date=lmp3,
            edd_date=calculate_edd(lmp3),
            gravida=1,
            parity=0,
            miscarriages=0,
            previous_children_count=0,
            previous_children=[],
            pregnancy_status="pregnant",
            high_risk_notes="Registered in 1st trimester; routine ANC follow-up active.",
            has_low_hemoglobin=False,
            has_bone_problem=False,
            iron_medication_provided=False,
            calcium_medication_provided=False,
            created_by_user_id=u_aww.id,
        )
        sample_cards.append((card3, None, False))

        lmp4 = today - timedelta(days=175)
        card4 = MCPCard(
            mcp_uid="MCP-2026-0004",
            centre_id=awc_niali.id,
            child_id=None,
            mother_name="Rashmita Rout",
            mother_age=29,
            mother_phone="+91-9437100404",
            blood_group="AB+",
            mother_height_cm=151.0,
            pre_pregnancy_weight_kg=58.0,
            lmp_date=lmp4,
            edd_date=calculate_edd(lmp4),
            gravida=3,
            parity=1,
            miscarriages=1,
            previous_children_count=1,
            previous_children=[
                {"name": "Suhana Rout", "age_or_dob": "3 years", "gender": "female", "living_status": "living", "notes": "Normal delivery"}
            ],
            pregnancy_status="pregnant",
            high_risk_notes="Low Hb + bone discomfort: Iron & Calcium medications provided; High BP + OGTT follow-up.",
            has_low_hemoglobin=True,
            has_bone_problem=True,
            iron_medication_provided=True,
            calcium_medication_provided=True,
            created_by_user_id=u_health.id,
        )
        sample_cards.append((card4, None, False))

        for card_obj, linked_child, is_delivered in sample_cards:
            db.add(card_obj)
            db.flush()

            # Mother vaccines
            for tmpl in MOTHER_VACCINE_TEMPLATE:
                due = card_obj.lmp_date + timedelta(days=tmpl["offset_days"])
                is_given = is_delivered or (tmpl["vaccine_code"] == "TD-1" and due <= today)
                if tmpl["vaccine_code"] == "TD-BOOSTER" and card_obj.gravida == 1:
                    continue
                db.add(VaccinationRecord(
                    mcp_card_id=card_obj.id,
                    beneficiary_type="mother",
                    vaccine_code=tmpl["vaccine_code"],
                    vaccine_name=tmpl["vaccine_name"],
                    protects_against=tmpl["protects_against"],
                    age_milestone=tmpl["age_milestone"],
                    is_major=tmpl["is_major"],
                    due_date=due,
                    given_date=due if is_given else None,
                    status="given" if is_given else ("overdue" if due < today else "due"),
                    recorded_by_user_id=u_health.id if is_given else None,
                ))

            # Child vaccines from birth if child is linked (BCG, OPV, Pentavalent, MR)
            if linked_child:
                for tmpl in CHILD_VACCINE_TEMPLATE:
                    if tmpl["female_only"] and linked_child.gender.lower() != "female":
                        continue
                    due = linked_child.date_of_birth + timedelta(days=tmpl["offset_days"])
                    given = due <= (today - timedelta(days=14)) and not (
                        card_obj.mcp_uid == "MCP-2026-0002" and tmpl["vaccine_code"] == "MR"
                    )
                    status_val = "given" if given else ("overdue" if due < today else "due")
                    db.add(VaccinationRecord(
                        mcp_card_id=card_obj.id,
                        beneficiary_type="child",
                        vaccine_code=tmpl["vaccine_code"],
                        vaccine_name=tmpl["vaccine_name"],
                        protects_against=tmpl["protects_against"],
                        age_milestone=tmpl["age_milestone"],
                        is_major=tmpl["is_major"],
                        due_date=due,
                        given_date=due if given else None,
                        status=status_val,
                        recorded_by_user_id=u_aww.id if given else None,
                    ))

            # Maternal BP, Diabetes & Urine tests
            bp_sys = 144 if card_obj.mcp_uid == "MCP-2026-0004" else 118
            bp_dia = 92 if card_obj.mcp_uid == "MCP-2026-0004" else 76
            glu_val = 152.0 if card_obj.mcp_uid in ("MCP-2026-0002", "MCP-2026-0004") else 112.0
            u_alb = "1+" if card_obj.mcp_uid == "MCP-2026-0004" else "negative"
            u_sug = "1+" if card_obj.mcp_uid == "MCP-2026-0002" else "negative"
            eval_bt = evaluate_maternal_blood_test(
                bp_systolic=bp_sys,
                bp_diastolic=bp_dia,
                glucose_test_type="2hr_ogtt_75g",
                blood_glucose_mg_dl=glu_val,
                urine_albumin=u_alb,
                urine_sugar=u_sug,
            )
            db.add(MaternalBloodTest(
                mcp_card_id=card_obj.id,
                test_date=min(today, card_obj.lmp_date + timedelta(days=80)),
                trimester=1 if not is_delivered and (today - card_obj.lmp_date).days < 98 else 2,
                bp_systolic=bp_sys,
                bp_diastolic=bp_dia,
                bp_status=eval_bt.bp_status,
                glucose_test_type="2hr_ogtt_75g",
                blood_glucose_mg_dl=glu_val,
                diabetes_status=eval_bt.diabetes_status,
                urine_albumin=u_alb,
                urine_sugar=u_sug,
                urine_test_status=eval_bt.urine_test_status,
                notes=eval_bt.summary_note,
                recorded_by_user_id=u_health.id,
            ))
        db.commit()

    # Seed community donations (donor details stored privately, never revealed in summary)
    if db.query(AnonymousDonation).count() == 0:
        for idx_d, (amt, purpose) in enumerate([
            (5000.0, "Maternal Iron & Calcium Medications"),
            (8500.0, "Child Nutrition & Take-Home Rations"),
            (3000.0, "MCP Card & Immunization Support"),
            (12000.0, "Anganwadi Health Camp Supplies"),
        ], start=1):
            db.add(AnonymousDonation(
                donor_name=f"Private Supporter {idx_d}",
                donor_contact=f"+91-900009000{idx_d}",
                payment_method="UPI",
                upi_reference=f"UPIREF202600{idx_d}",
                amount_inr=amt,
                purpose=purpose,
            ))
        db.commit()

    # Phase 3: Seed Digital MCP Cards (Mock maternal, birth, vaccination & checkup records)
    if db.query(MCPCardRecord).count() == 0:
        all_children = db.query(Child).all()
        blood_groups = ["O+", "A+", "B+", "AB+", "O-"]
        for idx, ch in enumerate(all_children):
            mother_name = (
                ch.guardian.full_name
                if ch.guardian and ch.guardian.relationship_to_child.lower() == "mother"
                else f"Smt. {ch.full_name.split()[0]}'s Mother ({ch.full_name.split()[-1]})"
            )
            birth_wt = round(2.5 + ((idx % 6) * 0.18), 2)
            card = MCPCardRecord(
                child_id=ch.id,
                mcp_card_number=f"MCP-{ch.child_uid.replace('PP-', '')}",
                mother_name=mother_name,
                mother_age_years=22 + (idx % 9),
                mother_blood_group=blood_groups[idx % len(blood_groups)],
                mother_phone=ch.guardian.phone if ch.guardian else "+91-9437000000",
                antenatal_visits_count=4 if idx % 4 != 0 else 3,
                tt_immunization_status="TT-1 & TT-2 Completed",
                maternal_hb_g_dl=round(10.6 + ((idx % 5) * 0.3), 1),
                ifa_tablets_received=100 if idx % 3 != 0 else 80,
                maternal_risk_notes=(
                    "Mild maternal anemia noted during 3rd trimester; IFA & dietary counselling provided (mock demo)."
                    if idx % 3 == 0
                    else "Routine ANC completed with institutional delivery (mock demo)."
                ),
                birth_weight_kg=birth_wt,
                birth_length_cm=round(47.5 + ((idx % 5) * 0.6), 1),
                gestational_age_weeks=38 + (idx % 3),
                delivery_type="normal" if idx % 4 != 0 else "cesarean",
                place_of_birth=f"{ch.village} CHC / PHC, {ch.district}",
                cry_at_birth="immediate",
                early_breastfeeding_initiated=True,
                counselling_notes="Exclusive breastfeeding counselled for 6 months; complementary feeding + handwashing reinforced.",
                created_by_user_id=u_aww.id,
                updated_by_user_id=u_aww.id,
            )
            db.add(card)
            db.flush()

            dob = ch.date_of_birth
            age_days = (today - dob).days
            uip_schedule = [
                ("BCG", "At Birth", 0),
                ("OPV-0", "At Birth", 0),
                ("Hepatitis B (Birth Dose)", "At Birth", 0),
                ("Pentavalent-1 & OPV-1", "6 Weeks", 42),
                ("Pentavalent-2 & OPV-2", "10 Weeks", 70),
                ("Pentavalent-3 & OPV-3", "14 Weeks", 98),
                ("MR-1 (Measles-Rubella)", "9 Months", 275),
                ("DPT Booster-1 & OPV Booster", "16–24 Months", 540),
            ]
            for v_name, dose_lbl, offset_days in uip_schedule:
                due_dt = dob + timedelta(days=offset_days)
                if age_days >= offset_days + 14:
                    v_status = "missed" if (idx % 7 == 0 and offset_days == 275) else "completed"
                else:
                    v_status = "due"
                db.add(
                    MCPVaccination(
                        mcp_card_id=card.id,
                        child_id=ch.id,
                        vaccine_name=v_name,
                        dose_label=dose_lbl,
                        due_date=due_dt,
                        administered_date=due_dt if v_status == "completed" else None,
                        status=v_status,
                        batch_number=f"UIP-26-{100 + idx}" if v_status == "completed" else "",
                        administered_by=f"{ch.centre.name if ch.centre else 'AWC'} ANM",
                    )
                )

            db.add(
                MCPHealthCheckup(
                    mcp_card_id=card.id,
                    child_id=ch.id,
                    checkup_date=today - timedelta(days=20 + (idx % 15)),
                    visit_type="routine_awc" if ch.centre and ch.centre.centre_type == "anganwadi" else "rbsk_screening",
                    temperature_c=36.7,
                    findings="General activity normal; growth & dietary diversity reviewed with caregiver.",
                    counselling_given="Include daily dal, green leafy vegetables, and safe drinking water.",
                    vitamin_a_given=age_days >= 275,
                    deworming_given=age_days >= 365,
                    recorded_by_name=u_aww.full_name,
                )
            )
        db.commit()

    return {
        "children": db.query(Child).count(),
        "measurements": db.query(GrowthMeasurement).count(),
        "users": db.query(User).count(),
    }
