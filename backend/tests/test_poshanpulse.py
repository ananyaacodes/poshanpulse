from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import os

import pytest
from fastapi.testclient import TestClient

os.environ["DATABASE_URL"] = "sqlite:///./test_poshanpulse.db"

from app.database.reset_utils import reset_and_reseed_database
from app.database.session import Base, SessionLocal, engine
from app.main import app


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        reset_and_reseed_database(db)
    finally:
        db.close()
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.path.exists("test_poshanpulse.db"):
        os.remove("test_poshanpulse.db")


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_dashboard(client: TestClient):
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["demo_mode"] is True

    headers = _login(client, "admin@poshanpulse.in", "Admin@Pulse2026")
    dash = client.get("/api/analytics/dashboard", headers=headers)
    assert dash.status_code == 200
    data = dash.json()
    assert data["kpis"]["total_registered_children"] >= 20
    assert len(data["children_needing_attention"]) > 0
    assert len(data["charts"]["monthly_growth_activity"]) == 6


def test_rbac_enforcement_and_centre_scoping(client: TestClient):
    aww_headers = _login(client, "ananya.aww@poshanpulse.in", "Worker@Pulse2026")
    # Anganwadi worker cannot record anemia screening (healthcare_professional / admin only)
    resp = client.post(
        "/api/anemia/screenings",
        headers=aww_headers,
        json={
            "child_id": 1,
            "screening_date": date.today().isoformat(),
            "hemoglobin_value": 10.1,
            "unit": "g/dL",
            "testing_method": "digital_hemoglobinometer",
        },
    )
    assert resp.status_code == 403

    # Anganwadi worker cannot reset demo data
    reset_resp = client.post("/api/demo/reset", headers=aww_headers)
    assert reset_resp.status_code == 403

    # Anganwadi worker only sees assigned Balipatna AWC-04 children
    dir_resp = client.get("/api/children", headers=aww_headers)
    assert dir_resp.status_code == 200
    for item in dir_resp.json()["items"]:
        assert "Balipatna" in item["centre_name"]


def test_full_hackathon_journey_and_reports(client: TestClient):
    aww_headers = _login(client, "ananya.aww@poshanpulse.in", "Worker@Pulse2026")
    dr_headers = _login(client, "dr.meera@poshanpulse.in", "Health@Pulse2026")

    # Step 1: Register a child
    dob = (date.today() - timedelta(days=900)).isoformat()
    reg_payload = {
        "full_name": "Kavya Mohapatra",
        "date_of_birth": dob,
        "gender": "female",
        "guardian_name": "Sunita Mohapatra",
        "guardian_relationship": "Mother",
        "guardian_phone": "+91-9000099999",
        "village": "Balipatna",
        "district": "Khordha",
        "centre_id": 1,
        "dietary_preference": "vegetarian",
        "food_allergies": "Peanut allergy",
    }
    reg = client.post("/api/children", headers=aww_headers, json=reg_payload)
    assert reg.status_code == 201
    child_id = reg.json()["id"]

    # Duplicate check catches it
    dup = client.post("/api/children", headers=aww_headers, json=reg_payload)
    assert dup.status_code == 409

    # Step 2 & 3: Record Growth (low weight/height triggers alert & WHO Z-scores)
    meas = client.post(
        "/api/growth/measurements",
        headers=aww_headers,
        json={
            "child_id": child_id,
            "measurement_date": date.today().isoformat(),
            "height_cm": 79.0,
            "weight_kg": 8.4,
            "measurement_method": "standing_height",
            "measurement_context": "routine_monthly",
        },
    )
    assert meas.status_code == 201
    ga = meas.json()["assessment"]
    assert ga["waz"] is not None and ga["waz"] < -2.0
    assert ga["whz"] is not None
    assert ga["overall_status"] in ("moderate_concern", "severe_concern")

    # Step 4: Explainable Nutrition Intelligence
    nut = client.post(
        "/api/nutrition/assessments",
        headers=aww_headers,
        json={
            "child_id": child_id,
            "meals_per_day": 2,
            "consumes_pulses": True,
            "consumes_greens": False,
            "consumes_milk_curd": False,
            "consumes_fruits": False,
            "consumes_eggs": False,
            "consumes_millets": False,
        },
    )
    assert nut.status_code == 201
    nut_data = nut.json()
    assert nut_data["risk_level"] == "high"
    assert len(nut_data["explanation_items"]) >= 2
    assert any("Nut allergy noted" in rec for rec in nut_data["recommendations"])

    # Healthcare Professional records Anemia Screening
    hb = client.post(
        "/api/anemia/screenings",
        headers=dr_headers,
        json={
            "child_id": child_id,
            "screening_date": date.today().isoformat(),
            "hemoglobin_value": 9.7,
            "unit": "g/dL",
            "testing_method": "hemocue",
            "notes": "Requires clinician follow-up",
        },
    )
    assert hb.status_code == 201
    assert hb.json()["screening_status"] == "moderate_concern"

    # Step 5, 6, 7: Alert -> Create Follow-up -> Complete Follow-up
    alerts = client.get("/api/alerts", headers=dr_headers).json()["items"]
    child_alerts = [a for a in alerts if a["child_id"] == child_id]
    assert len(child_alerts) >= 1

    fu = client.post(
        "/api/follow-ups",
        headers=dr_headers,
        json={
            "child_id": child_id,
            "alert_id": child_alerts[0]["id"],
            "scheduled_date": (date.today() + timedelta(days=3)).isoformat(),
            "priority": "high",
            "action_plan": "Home counselling and PHC medical officer review.",
        },
    )
    assert fu.status_code == 201
    fu_id = fu.json()["id"]

    fu_done = client.put(
        f"/api/follow-ups/{fu_id}",
        headers=aww_headers,
        json={
            "status": "completed",
            "notes": "Visited home, caregiver briefed.",
            "outcome": "PHC visit completed and diet plan adopted.",
        },
    )
    assert fu_done.status_code == 200
    assert fu_done.json()["status"] == "completed"

    # Step 8: PDF & CSV Report Generation
    pdf_resp = client.get(f"/api/reports/children/{child_id}?format=pdf", headers=aww_headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    csv_resp = client.get("/api/reports/centre?report_type=centre&format=csv", headers=dr_headers)
    assert csv_resp.status_code == 200
    assert "Child ID" in csv_resp.text


def test_offline_sync_idempotency_and_conflict_detection(client: TestClient):
    aww_headers = _login(client, "ananya.aww@poshanpulse.in", "Worker@Pulse2026")
    mut_id = "offline-meas-test-001"
    batch_payload = {
        "mutations": [
            {
                "client_mutation_id": mut_id,
                "entity_type": "growth_measurement",
                "payload": {
                    "child_id": 1,
                    "measurement_date": date.today().isoformat(),
                    "height_cm": 81.5,
                    "weight_kg": 10.6,
                    "measurement_method": "recumbent_length",
                    "measurement_context": "routine_monthly",
                },
            }
        ]
    }
    r1 = client.post("/api/sync/batch", headers=aww_headers, json=batch_payload)
    assert r1.status_code == 200
    assert r1.json()["results"][0]["status"] == "synced"

    # Replay same mutation -> prevented duplicate
    r2 = client.post("/api/sync/batch", headers=aww_headers, json=batch_payload)
    assert r2.status_code == 200
    assert "duplicate mutation prevented" in r2.json()["results"][0]["message"].lower()

    # Conflict test on follow-up update with stale client timestamp
    fups = client.get("/api/follow-ups", headers=aww_headers).json()["items"]
    if fups:
        stale_ts = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        conflict_resp = client.post(
            "/api/sync/batch",
            headers=aww_headers,
            json={
                "mutations": [
                    {
                        "client_mutation_id": "offline-fu-conflict-001",
                        "entity_type": "follow_up_update",
                        "client_updated_at": stale_ts,
                        "payload": {"follow_up_id": fups[0]["id"], "status": "completed", "notes": "Stale edit"},
                    }
                ]
            },
        )
        assert conflict_resp.status_code == 200
        assert conflict_resp.json()["results"][0]["status"] == "conflict"


def test_community_insights_privacy(client: TestClient):
    headers = _login(client, "admin@poshanpulse.in", "Admin@Pulse2026")
    resp = client.get("/api/analytics/community", headers=headers)
    assert resp.status_code == 200
    text_body = resp.text
    assert "Aarav Behera" not in text_body
    assert "PP-2026-" not in text_body
    assert len(resp.json()["centre_coverage"]) == 4


def test_mcp_card_pregnancy_blood_tests_and_birth_vaccines(client: TestClient):
    aww_headers = _login(client, "ananya.aww@poshanpulse.in", "Worker@Pulse2026")

    # 1. Mother registers early in pregnancy with miscarriages, previous children, and low Hb / bone conditions
    lmp = (date.today() - timedelta(days=90)).isoformat()
    create_resp = client.post(
        "/api/mcp-cards",
        headers=aww_headers,
        json={
            "centre_id": 1,
            "mother_name": "Lopamudra Das",
            "mother_age": 25,
            "mother_phone": "+91-9437112233",
            "blood_group": "A+",
            "lmp_date": lmp,
            "gravida": 4,
            "parity": 2,
            "miscarriages": 1,
            "previous_children_count": 2,
            "previous_children": [
                {"name": "Rohan Das", "age_or_dob": "5 years", "gender": "male", "living_status": "living", "notes": ""},
                {"name": "Ananya Das", "age_or_dob": "3 years", "gender": "female", "living_status": "living", "notes": ""},
            ],
            "pregnancy_status": "pregnant",
            "has_low_hemoglobin": True,
            "has_bone_problem": True,
        },
    )
    assert create_resp.status_code == 201
    card = create_resp.json()
    card_id = card["id"]
    assert card["child"] is None
    assert card["mother"]["miscarriages"] == 1
    assert card["mother"]["previous_children_count"] == 2
    assert len(card["mother"]["previous_children"]) == 2
    assert card["mother"]["iron_medication_provided"] is True
    assert card["mother"]["calcium_medication_provided"] is True
    assert len(card["mother_vaccinations"]) >= 2  # Td-1, Td-2

    # 2. Log maternal BP, Diabetes & Urine test
    bt_resp = client.post(
        f"/api/mcp-cards/{card_id}/blood-tests",
        headers=aww_headers,
        json={
            "test_date": date.today().isoformat(),
            "trimester": 1,
            "bp_systolic": 144,
            "bp_diastolic": 92,
            "glucose_test_type": "2hr_ogtt_75g",
            "blood_glucose_mg_dl": 152.0,
            "urine_albumin": "1+",
            "urine_sugar": "trace",
        },
    )
    assert bt_resp.status_code == 201
    bt_data = bt_resp.json()["latest_blood_test"]
    assert bt_data["bp_status"] == "high_bp_risk"
    assert bt_data["diabetes_status"] == "gestational_diabetes_risk"
    assert bt_data["urine_test_status"] == "proteinuria_risk"

    # 3. Register newborn child and link to the MCP Card -> generates only BCG, OPV, Pentavalent, MR
    child_resp = client.post(
        "/api/children",
        headers=aww_headers,
        json={
            "full_name": "Baby Das",
            "date_of_birth": date.today().isoformat(),
            "gender": "female",
            "guardian_name": "Lopamudra Das",
            "guardian_relationship": "Mother",
            "guardian_phone": "+91-9437112233",
            "village": "Balipatna",
            "district": "Khordha",
            "centre_id": 1,
        },
    )
    assert child_resp.status_code == 201
    new_child_id = child_resp.json()["id"]

    link_resp = client.patch(
        f"/api/mcp-cards/{card_id}",
        headers=aww_headers,
        json={
            "child_id": new_child_id,
            "breastfed_within_1hr": True,
            "exclusive_breastfeeding_months": 1,
        },
    )
    assert link_resp.status_code == 200
    linked = link_resp.json()
    assert linked["child"]["id"] == new_child_id
    assert linked["child_nutrition"]["breastfed_within_1hr"] is True
    codes = {v["vaccine_code"] for v in linked["child_vaccinations"]}
    assert codes == {"BCG", "OPV", "PENTAVALENT", "MR"}
    bcg = next(v for v in linked["child_vaccinations"] if v["vaccine_code"] == "BCG")

    # 4. Mark BCG vaccine given
    vax_resp = client.patch(
        f"/api/mcp-cards/{card_id}/vaccinations/{bcg['id']}",
        headers=aww_headers,
        json={"status": "given", "given_date": date.today().isoformat()},
    )
    assert vax_resp.status_code == 200
    assert vax_resp.json()["vaccine_summary"]["child_given"] >= 1

    # 5. Donations collect private name/contact + UPI but reveal only totals and count
    don_before = client.get("/api/donations/summary", headers=aww_headers).json()
    don_post = client.post(
        "/api/donations",
        headers=aww_headers,
        json={
            "donor_name": "Secret Supporter",
            "donor_contact": "+91-9988776655",
            "payment_method": "UPI",
            "upi_reference": "secret@okaxis",
            "amount_inr": 1500,
            "purpose": "Maternal Iron & Calcium Medications",
        },
    )
    assert don_post.status_code == 201
    don_after = don_post.json()
    assert don_after["donation_count"] == don_before["donation_count"] + 1
    assert don_after["total_amount_inr"] == don_before["total_amount_inr"] + 1500
    assert "Secret Supporter" not in don_post.text
    assert "+91-9988776655" not in don_post.text
    assert "secret@okaxis" not in don_post.text

    # 6. Child height cannot decrease across measurements
    m1 = client.post(
        "/api/growth/measurements",
        headers=aww_headers,
        json={
            "child_id": new_child_id,
            "measurement_date": date.today().isoformat(),
            "height_cm": 50.0,
            "weight_kg": 3.2,
            "measurement_method": "recumbent_length",
            "measurement_context": "initial_intake",
        },
    )
    assert m1.status_code == 201
    m2_bad = client.post(
        "/api/growth/measurements",
        headers=aww_headers,
        json={
            "child_id": new_child_id,
            "measurement_date": date.today().isoformat(),
            "height_cm": 48.0,
            "weight_kg": 3.3,
            "measurement_method": "recumbent_length",
            "measurement_context": "follow_up",
        },
    )
    assert m2_bad.status_code == 400
