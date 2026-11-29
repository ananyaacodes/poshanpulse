from __future__ import annotations

import csv
import io
from datetime import datetime, timezone
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _build_pdf_document(title: str, subtitle: str, metadata_rows: list[tuple[str, str]], sections: list[dict[str, Any]]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "PoshanTitle",
        parent=styles["Heading1"],
        fontSize=16,
        textColor=colors.HexColor("#0F2942"),
        spaceAfter=4,
    )
    sub_style = ParagraphStyle(
        "PoshanSub",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#0D9488"),
        spaceAfter=10,
    )
    section_style = ParagraphStyle(
        "PoshanSection",
        parent=styles["Heading2"],
        fontSize=11.5,
        textColor=colors.HexColor("#0F2942"),
        spaceBefore=10,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "PoshanBody",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1E293B"),
    )

    elements: list[Any] = [
        Paragraph(f"POSHANPULSE — {title}", title_style),
        Paragraph(subtitle, sub_style),
    ]

    if metadata_rows:
        meta_table = Table([[Paragraph(f"<b>{k}</b>", body_style), Paragraph(v, body_style)] for k, v in metadata_rows], colWidths=[48 * mm, 128 * mm])
        meta_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E2E8F0")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ])
        )
        elements.append(meta_table)
        elements.append(Spacer(1, 8))

    for sec in sections:
        elements.append(Paragraph(sec["heading"], section_style))
        if sec.get("paragraphs"):
            for p in sec["paragraphs"]:
                elements.append(Paragraph(p, body_style))
                elements.append(Spacer(1, 3))
        if sec.get("table"):
            rows = sec["table"]
            formatted_rows = [[Paragraph(str(cell), body_style) for cell in row] for row in rows]
            tbl = Table(formatted_rows, repeatRows=1)
            tbl.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F2942")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                    ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E2E8F0")),
                    ("PADDING", (0, 0), (-1, -1), 4),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ])
            )
            elements.append(tbl)
            elements.append(Spacer(1, 6))

    elements.append(Spacer(1, 8))
    elements.append(
        Paragraph(
            "<i>Disclaimer: POSHANPULSE is a hackathon screening & monitoring decision-support prototype. "
            "It is not a substitute for clinical diagnosis or qualified medical assessment.</i>",
            body_style,
        )
    )
    doc.build(elements)
    return buffer.getvalue()


def generate_child_report_pdf(child_data: dict[str, Any]) -> bytes:
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    meta = [
        ("Child ID", child_data["child_uid"]),
        ("Full Name", child_data["full_name"]),
        ("DOB / Gender", f"{child_data['date_of_birth']} ({child_data['gender'].title()}, {child_data['age_months']} mo)"),
        ("Centre / District", f"{child_data['centre_name']} — {child_data['village']}, {child_data['district']}"),
        ("Guardian", f"{child_data['guardian_name']} ({child_data['guardian_phone']})"),
        ("Dietary Profile", f"{child_data['dietary_preference'].replace('_', ' ').title()} | Allergies: {child_data['food_allergies']}"),
        ("Generated On", generated_at),
    ]

    growth_rows = [["Date", "Age (mo)", "Ht (cm)", "Wt (kg)", "WAZ", "HAZ", "WHZ/BAZ", "Status"]]
    for g in child_data.get("measurements", []):
        a = g.get("assessment") or {}
        whz_baz = a.get("whz") if a.get("whz") is not None else a.get("baz")
        growth_rows.append([
            str(g["measurement_date"]),
            str(g["age_months"]),
            f"{g['height_cm']:.1f}",
            f"{g['weight_kg']:.1f}",
            str(a.get("waz") if a.get("waz") is not None else "N/A"),
            str(a.get("haz") if a.get("haz") is not None else "N/A"),
            str(whz_baz if whz_baz is not None else "N/A"),
            str(a.get("overall_status", "pending")).replace("_", " "),
        ])
    if len(growth_rows) == 1:
        growth_rows.append(["—", "—", "—", "—", "—", "—", "—", "No growth records"])

    anemia_rows = [["Date", "Hb (g/dL)", "Adj Hb", "Method", "Status", "Follow-up Guidance"]]
    for s in child_data.get("anemia_screenings", []):
        anemia_rows.append([
            str(s["screening_date"]),
            f"{s['normalized_hb_g_dl']:.1f}",
            f"{s['altitude_adjusted_hb_g_dl']:.1f}",
            s["testing_method"].replace("_", " "),
            s["screening_status"].replace("_", " "),
            s["recommended_follow_up"][:90],
        ])
    if len(anemia_rows) == 1:
        anemia_rows.append(["—", "—", "—", "—", "—", "No anemia screenings recorded"])

    nutrition_paragraphs: list[str] = []
    latest_nut = (child_data.get("nutrition_assessments") or [None])[0]
    if latest_nut:
        nutrition_paragraphs.append(
            f"<b>Latest Risk Level:</b> {latest_nut['risk_level'].upper()} | "
            f"<b>Dietary Diversity:</b> {latest_nut['dietary_diversity_score']}/6 | "
            f"<b>Meals/Day:</b> {latest_nut['meals_per_day']}"
        )
        for rec in latest_nut.get("recommendations", [])[:5]:
            nutrition_paragraphs.append(f"• {rec}")
    else:
        nutrition_paragraphs.append("No nutrition intelligence assessment recorded yet.")

    followup_rows = [["Scheduled", "Priority", "Status", "Action Plan", "Outcome / Notes"]]
    for f in child_data.get("follow_ups", []):
        followup_rows.append([
            str(f["scheduled_date"]),
            f["priority"].upper(),
            f["status"].replace("_", " ").title(),
            f["action_plan"][:75],
            (f["outcome"] or f["notes"] or "—")[:75],
        ])
    if len(followup_rows) == 1:
        followup_rows.append(["—", "—", "—", "No follow-ups logged", "—"])

    sections = [
        {"heading": "1. Growth Monitoring History (WHO Standards / Reference)", "table": growth_rows},
        {"heading": "2. Explainable Nutrition Intelligence Summary", "paragraphs": nutrition_paragraphs},
        {"heading": "3. Hemoglobin / Anemia Screening History (WHO 2024 Cutoffs)", "table": anemia_rows},
        {"heading": "4. Follow-Up & Referral Tracking", "table": followup_rows},
    ]

    return _build_pdf_document(
        "Individual Child Health Monitoring Report",
        "Every Child. Every Growth Milestone. Every Opportunity.",
        meta,
        sections,
    )


def generate_report_csv(headers: list[str], rows: list[list[Any]]) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    for row in rows:
        writer.writerow(row)
    return output.getvalue().encode("utf-8-sig")


def generate_summary_report_pdf(
    *,
    report_title: str,
    centre_label: str,
    filters_desc: str,
    summary_lines: list[str],
    table_headers: list[str],
    table_rows: list[list[Any]],
) -> bytes:
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    meta = [
        ("Report Type", report_title),
        ("Centre / Scope", centre_label),
        ("Applied Filters", filters_desc or "All authorized records"),
        ("Generated On", generated_at),
        ("Data Source", "POSHANPULSE Relational Database (WHO 2006/2007 Growth & WHO 2024 Hb Standards)"),
    ]
    rows = [table_headers] + (table_rows if table_rows else [["No matching records"] + [""] * (len(table_headers) - 1)])
    sections = [
        {"heading": "Executive Summary", "paragraphs": summary_lines},
        {"heading": "Detailed Records", "table": rows},
    ]
    return _build_pdf_document(report_title, "Centre & Programme Monitoring Report", meta, sections)
