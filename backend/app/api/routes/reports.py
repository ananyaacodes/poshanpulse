from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload

from app.api.deps import ensure_child_access, get_current_user, scope_children_query
from app.api.routes.children import get_child_profile
from app.database.session import get_db
from app.models.models import AnemiaScreening, Centre, Child, FollowUp, GrowthAssessment, GrowthMeasurement, NutritionAssessment, User
from app.services.report_service import generate_child_report_pdf, generate_report_csv, generate_summary_report_pdf

router = APIRouter(prefix="/api/reports", tags=["Reports & Exports"])


@router.get("/children/{child_id}")
def export_child_report(
    child_id: int,
    format: str = Query(default="pdf", pattern="^(pdf|csv)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_child_profile(child_id=child_id, current_user=current_user, db=db)
    child_uid = profile["child"]["child_uid"]

    if format == "csv":
        headers = ["Child ID", "Child Name", "Date", "Age (mo)", "Height (cm)", "Weight (kg)", "WAZ", "HAZ", "WHZ", "BAZ", "Growth Status"]
        rows = []
        for m in profile["measurements"]:
            a = m.get("assessment") or {}
            rows.append([
                child_uid,
                profile["child"]["full_name"],
                m["measurement_date"],
                m["age_months"],
                m["height_cm"],
                m["weight_kg"],
                a.get("waz", ""),
                a.get("haz", ""),
                a.get("whz", ""),
                a.get("baz", ""),
                a.get("overall_status", ""),
            ])
        csv_bytes = generate_report_csv(headers, rows)
        return Response(
            content=csv_bytes,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{child_uid}_growth_report.csv"'},
        )

    pdf_bytes = generate_child_report_pdf({**profile["child"], **profile})
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{child_uid}_monitoring_report.pdf"'},
    )


@router.get("/centre")
def export_programme_report(
    report_type: str = Query(default="centre", pattern="^(nutrition|anemia|centre|followup|monthly)$"),
    format: str = Query(default="pdf", pattern="^(pdf|csv)$"),
    centre_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    children_q = scope_children_query(
        db.query(Child).options(joinedload(Child.centre)), current_user
    )
    if centre_id is not None:
        children_q = children_q.filter(Child.centre_id == centre_id)
    children = children_q.order_by(Child.id.asc()).all()
    child_ids = [c.id for c in children]

    centre_label = "All Authorized Centres"
    if centre_id is not None:
        c_obj = db.query(Centre).filter(Centre.id == centre_id).first()
        if c_obj:
            centre_label = f"{c_obj.name} ({c_obj.district})"

    title_map = {
        "nutrition": "Nutrition Monitoring Report",
        "anemia": "Anemia Screening Summary",
        "centre": "Centre-Level Monitoring Report",
        "followup": "Follow-up Completion Report",
        "monthly": "Monthly Activity Report",
    }
    report_title = title_map[report_type]

    headers: list[str] = []
    rows: list[list] = []
    summary_lines: list[str] = [f"Total authorized children in scope: {len(children)}"]

    if report_type == "nutrition":
        headers = ["Child ID", "Name", "Centre", "Date", "Diversity", "Meals/Day", "Risk Level", "Top Guidance"]
        assessments = (
            db.query(NutritionAssessment)
            .filter(NutritionAssessment.child_id.in_(child_ids) if child_ids else False)
            .order_by(NutritionAssessment.assessment_date.desc())
            .all()
        )
        child_map = {c.id: c for c in children}
        for n in assessments:
            c = child_map.get(n.child_id)
            if not c:
                continue
            rows.append([
                c.child_uid,
                c.full_name,
                c.centre.name if c.centre else "",
                n.assessment_date.isoformat(),
                f"{n.dietary_diversity_score}/6",
                n.meals_per_day,
                n.risk_level.upper(),
                (n.recommendations[0][:75] if n.recommendations else ""),
            ])
        summary_lines.append(f"Nutrition assessments included: {len(rows)}")

    elif report_type == "anemia":
        headers = ["Child ID", "Name", "Centre", "Date", "Hb (g/dL)", "Adj Hb", "Method", "Status"]
        screenings = (
            db.query(AnemiaScreening)
            .filter(AnemiaScreening.child_id.in_(child_ids) if child_ids else False)
            .order_by(AnemiaScreening.screening_date.desc())
            .all()
        )
        child_map = {c.id: c for c in children}
        for s in screenings:
            c = child_map.get(s.child_id)
            if not c:
                continue
            rows.append([
                c.child_uid,
                c.full_name,
                c.centre.name if c.centre else "",
                s.screening_date.isoformat(),
                s.normalized_hb_g_dl,
                s.altitude_adjusted_hb_g_dl,
                s.testing_method.replace("_", " "),
                s.screening_status.replace("_", " "),
            ])
        summary_lines.append(f"Anemia screenings included: {len(rows)}")

    elif report_type == "followup":
        headers = ["Child ID", "Name", "Centre", "Scheduled", "Priority", "Status", "Action Plan", "Outcome"]
        fups = (
            db.query(FollowUp)
            .filter(FollowUp.child_id.in_(child_ids) if child_ids else False)
            .order_by(FollowUp.scheduled_date.desc())
            .all()
        )
        child_map = {c.id: c for c in children}
        for f in fups:
            c = child_map.get(f.child_id)
            if not c:
                continue
            rows.append([
                c.child_uid,
                c.full_name,
                c.centre.name if c.centre else "",
                f.scheduled_date.isoformat(),
                f.priority.upper(),
                f.status.replace("_", " "),
                f.action_plan[:60],
                (f.outcome or f.notes)[:60],
            ])
        completed = sum(1 for f in fups if f.status in ("completed", "referred"))
        summary_lines.append(f"Total follow-ups: {len(fups)} | Completed/Referred: {completed}")

    else:  # centre or monthly
        headers = ["Child ID", "Name", "Gender", "Centre", "Last Measured", "Ht/Wt", "Growth Status", "Monitoring"]
        for c in children:
            meas = (
                db.query(GrowthMeasurement)
                .options(joinedload(GrowthMeasurement.assessment))
                .filter(GrowthMeasurement.child_id == c.id)
                .order_by(GrowthMeasurement.measurement_date.desc())
                .first()
            )
            rows.append([
                c.child_uid,
                c.full_name,
                c.gender.title(),
                c.centre.name if c.centre else "",
                meas.measurement_date.isoformat() if meas else "None",
                f"{meas.height_cm}cm / {meas.weight_kg}kg" if meas else "—",
                meas.assessment.overall_status.replace("_", " ") if meas and meas.assessment else "pending",
                c.monitoring_status.replace("_", " "),
            ])
        this_month = date.today().replace(day=1)
        m_count = (
            db.query(GrowthMeasurement)
            .filter(GrowthMeasurement.child_id.in_(child_ids) if child_ids else False, GrowthMeasurement.measurement_date >= this_month)
            .count()
        )
        summary_lines.append(f"Measurements recorded this month: {m_count}")

    if format == "csv":
        csv_bytes = generate_report_csv(headers, rows)
        return Response(
            content=csv_bytes,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="poshanpulse_{report_type}_report.csv"'},
        )

    pdf_bytes = generate_summary_report_pdf(
        report_title=report_title,
        centre_label=centre_label,
        filters_desc=f"Report={report_type}, CentreFilter={centre_id or 'All'}",
        summary_lines=summary_lines,
        table_headers=headers,
        table_rows=rows,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="poshanpulse_{report_type}_report.pdf"'},
    )
