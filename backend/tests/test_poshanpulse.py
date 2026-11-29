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
