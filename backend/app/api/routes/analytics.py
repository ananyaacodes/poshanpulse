from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles, scope_children_query
from app.database.reset_utils import reset_and_reseed_database
from app.database.session import get_db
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
    MaternalBloodTest,
    MCPCard,
    NutritionAssessment,
    User,
    VaccinationRecord,
)

router = APIRouter(prefix="/api", tags=["Analytics & Demo Control"])


def _age_group(dob: date, ref: date) -> str:
    m = (ref - dob).days / 30.4375
    if m < 24:
        return "0–2 yrs"
    if m < 60:
        return "2–5 yrs"
    if m < 144:
        return "5–12 yrs"
    return "12–18 yrs"


@router.get("/analytics/dashboard")
def get_dashboard_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today = date.today()
    month_start = today.replace(day=1)

    children = (
        scope_children_query(db.query(Child).options(joinedload(Child.centre)), current_user)
        .order_by(Child.id.asc())
        .all()
    )
    child_ids = [c.id for c in children]
    total_children = len(children)

    measurements = (
        db.query(GrowthMeasurement)
        .filter(GrowthMeasurement.child_id.in_(child_ids) if child_ids else False)
        .all()
    )
    monitored_this_month = len({m.child_id for m in measurements if m.measurement_date >= month_start})

    growth_assessments = (
        db.query(GrowthAssessment)
        .filter(GrowthAssessment.child_id.in_(child_ids) if child_ids else False)
        .all()
    )
    nutrition_assessments = (
        db.query(NutritionAssessment)
        .filter(NutritionAssessment.child_id.in_(child_ids) if child_ids else False)
        .all()
    )
    anemia_screenings = (
        db.query(AnemiaScreening)
        .filter(AnemiaScreening.child_id.in_(child_ids) if child_ids else False)
        .all()
    )
    follow_ups = (
        db.query(FollowUp)
        .filter(FollowUp.child_id.in_(child_ids) if child_ids else False)
        .all()
    )
    open_alerts = (
        db.query(Alert)
        .options(joinedload(Alert.child).joinedload(Child.centre))
        .filter(
            Alert.child_id.in_(child_ids) if child_ids else False,
            Alert.status.in_(["open", "acknowledged", "in_progress"]),
        )
        .order_by(Alert.created_at.desc())
        .all()
    )

    requiring_followup_ids = {
        f.child_id for f in follow_ups if f.status not in ("completed", "referred")
    } | {a.child_id for a in open_alerts}
    follow_ups_due = sum(
        1 for f in follow_ups if f.status not in ("completed", "referred") and f.scheduled_date <= today + timedelta(days=7)
    )

    children_with_growth = {g.child_id for g in growth_assessments}
    children_with_nutrition = {n.child_id for n in nutrition_assessments}
    pending_assessments = sum(1 for c in children if c.id not in children_with_growth or c.id not in children_with_nutrition)

    # 1. Monthly Growth Monitoring Activity (last 6 months)
    monthly_counts: dict[str, dict[str, int]] = {}
    for offset in range(5, -1, -1):
        y = today.year
        m = today.month - offset
        while m <= 0:
            m += 12
            y -= 1
        key = f"{y:04d}-{m:02d}"
        label = date(y, m, 1).strftime("%b %Y")
        monthly_counts[key] = {"month": label, "measurements": 0, "flagged": 0}

    ga_by_meas = {g.measurement_id: g for g in growth_assessments}
    for m in measurements:
        key = m.measurement_date.strftime("%Y-%m")
        if key in monthly_counts:
            monthly_counts[key]["measurements"] += 1
            ga = ga_by_meas.get(m.id)
            if ga and ga.overall_status in ("moderate_concern", "severe_concern"):
                monthly_counts[key]["flagged"] += 1

    # 2. Nutrition Risk Distribution (latest per child)
    latest_nut_by_child: dict[int, NutritionAssessment] = {}
    for n in sorted(nutrition_assessments, key=lambda x: (x.assessment_date, x.id)):
        latest_nut_by_child[n.child_id] = n

    nut_dist = {"low": 0, "moderate": 0, "high": 0, "pending": 0}
    for c in children:
        na = latest_nut_by_child.get(c.id)
        if na:
            nut_dist[na.risk_level] = nut_dist.get(na.risk_level, 0) + 1
        else:
            nut_dist["pending"] += 1

    nutrition_risk_distribution = [
        {"name": "Low Risk", "value": nut_dist["low"], "key": "low"},
        {"name": "Moderate Risk", "value": nut_dist["moderate"], "key": "moderate"},
        {"name": "High Risk", "value": nut_dist["high"], "key": "high"},
        {"name": "Pending", "value": nut_dist["pending"], "key": "pending"},
    ]

    # 3. Age Group Distribution
    age_counts: dict[str, int] = defaultdict(int)
    for c in children:
        age_counts[_age_group(c.date_of_birth, today)] += 1
    age_group_distribution = [
        {"age_group": grp, "children": age_counts.get(grp, 0)}
        for grp in ("0–2 yrs", "2–5 yrs", "5–12 yrs", "12–18 yrs")
    ]

    # 4. Assessment Completion Rate
    assessment_completion_rate = [
        {
            "module": "Growth",
            "completed": len(children_with_growth),
            "pending": max(0, total_children - len(children_with_growth)),
            "rate": round((len(children_with_growth) / total_children) * 100, 1) if total_children else 0,
        },
        {
            "module": "Nutrition",
            "completed": len(children_with_nutrition),
            "pending": max(0, total_children - len(children_with_nutrition)),
            "rate": round((len(children_with_nutrition) / total_children) * 100, 1) if total_children else 0,
        },
        {
            "module": "Anemia",
            "completed": len({s.child_id for s in anemia_screenings}),
            "pending": max(0, total_children - len({s.child_id for s in anemia_screenings})),
            "rate": round((len({s.child_id for s in anemia_screenings}) / total_children) * 100, 1) if total_children else 0,
        },
    ]

    # 5. Follow-up Status
    fu_counts = {"pending": 0, "scheduled": 0, "in_progress": 0, "completed": 0, "referred": 0}
    for f in follow_ups:
        fu_counts[f.status] = fu_counts.get(f.status, 0) + 1
    followup_status_chart = [
        {"status": k.replace("_", " ").title(), "count": v}
        for k, v in fu_counts.items()
    ]

    # 6. Centre-wise Monitoring Overview
    centre_map: dict[str, dict] = {}
    for c in children:
        cname = c.centre.name if c.centre else "Unknown"
        if cname not in centre_map:
            centre_map[cname] = {"centre": cname, "registered": 0, "monitored_month": 0, "attention": 0}
        centre_map[cname]["registered"] += 1
        if c.id in {m.child_id for m in measurements if m.measurement_date >= month_start}:
            centre_map[cname]["monitored_month"] += 1
        if c.id in requiring_followup_ids:
            centre_map[cname]["attention"] += 1

    # Priority Attention Section: "Children Needing Attention"
    priority_rank = {"high": 0, "medium": 1, "routine": 2}
    seen_child_attention: dict[int, dict] = {}
    for a in sorted(open_alerts, key=lambda x: (priority_rank.get(x.priority, 3), -x.id)):
        if a.child_id not in seen_child_attention:
            seen_child_attention[a.child_id] = {
                "child_id": a.child_id,
                "child_uid": a.child.child_uid,
                "child_name": a.child.full_name,
                "centre": a.child.centre.name if a.child.centre else "",
                "flagged_assessment": a.title,
                "reason": a.reason,
                "priority": a.priority,
                "recommended_next_action": a.recommended_action,
                "alert_id": a.id,
            }

    recent_logs = (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.actor))
        .filter((ActivityLog.child_id.in_(child_ids)) | (ActivityLog.child_id.is_(None)) if child_ids else True)
        .order_by(ActivityLog.created_at.desc())
        .limit(12)
        .all()
    )

    mcp_cards = db.query(MCPCard).all()
    mcp_card_ids = [m.id for m in mcp_cards]
    child_vaccinations = (
        db.query(VaccinationRecord)
        .filter(
            VaccinationRecord.mcp_card_id.in_(mcp_card_ids) if mcp_card_ids else False,
            VaccinationRecord.beneficiary_type == "child",
        )
        .all()
    )
    maternal_tests = (
        db.query(MaternalBloodTest)
        .filter(MaternalBloodTest.mcp_card_id.in_(mcp_card_ids) if mcp_card_ids else False)
        .all()
    )
    donations_total = db.query(func.coalesce(func.sum(AnonymousDonation.amount_inr), 0.0)).scalar() or 0.0
    donations_count = db.query(func.count(AnonymousDonation.id)).scalar() or 0

    return {
        "kpis": {
            "total_registered_children": total_children,
            "children_monitored_this_month": monitored_this_month,
            "children_requiring_followup": len(requiring_followup_ids),
            "growth_assessments_completed": len(growth_assessments),
            "nutrition_assessments_completed": len(nutrition_assessments),
            "pending_assessments": pending_assessments,
            "follow_ups_due": follow_ups_due,
            "mcp_cards_count": len(mcp_cards),
            "vaccines_given_count": sum(1 for v in child_vaccinations if v.status == "given"),
            "vaccines_due_or_overdue_count": sum(1 for v in child_vaccinations if v.status in ("due", "overdue")),
            "maternal_blood_flags_count": sum(
                1
                for t in maternal_tests
                if t.bp_status == "high_bp_risk"
                or t.diabetes_status != "normal"
                or t.urine_test_status in ("proteinuria_risk", "glycosuria_risk", "abnormal")
            ),
            "donations_total_amount_inr": round(float(donations_total), 2),
            "donations_count": int(donations_count),
        },
        "charts": {
            "monthly_growth_activity": list(monthly_counts.values()),
            "nutrition_risk_distribution": nutrition_risk_distribution,
            "age_group_distribution": age_group_distribution,
            "assessment_completion_rate": assessment_completion_rate,
            "followup_status": followup_status_chart,
            "centre_overview": list(centre_map.values()),
        },
        "children_needing_attention": list(seen_child_attention.values())[:10],
        "recent_activity": [
            {
                "id": log.id,
                "child_id": log.child_id,
                "action": log.action,
                "entity_type": log.entity_type,
                "actor_name": log.actor.full_name if log.actor else "System",
                "details": log.details,
                "created_at": log.created_at.isoformat(),
            }
            for log in recent_logs
        ],
    }


@router.get("/analytics/community")
def get_community_insights(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Aggregate-only Community Nutrition Insights.
    Strictly excludes individual child names, IDs, or guardian phone numbers.
    """
    today = date.today()
    month_start = today.replace(day=1)

    centres = db.query(Centre).options(joinedload(Centre.institution)).order_by(Centre.id.asc()).all()
    children = db.query(Child).all()
    measurements = db.query(GrowthMeasurement).all()
    growth_assessments = db.query(GrowthAssessment).all()
    nutrition_assessments = db.query(NutritionAssessment).all()
    anemia_screenings = db.query(AnemiaScreening).all()
    follow_ups = db.query(FollowUp).all()

    latest_growth: dict[int, GrowthAssessment] = {}
    for g in sorted(growth_assessments, key=lambda x: (x.assessment_date, x.id)):
        latest_growth[g.child_id] = g

    latest_nut: dict[int, NutritionAssessment] = {}
    for n in sorted(nutrition_assessments, key=lambda x: (x.assessment_date, x.id)):
        latest_nut[n.child_id] = n

    latest_hb: dict[int, AnemiaScreening] = {}
    for s in sorted(anemia_screenings, key=lambda x: (x.screening_date, x.id)):
        latest_hb[s.child_id] = s

    monitored_month_ids = {m.child_id for m in measurements if m.measurement_date >= month_start}

    centre_rows = []
    areas_needing_monitoring = []
    for centre in centres:
        c_children = [c for c in children if c.centre_id == centre.id]
        n_reg = len(c_children)
        if n_reg == 0:
            continue
        c_ids = {c.id for c in c_children}
        monitored = sum(1 for cid in c_ids if cid in monitored_month_ids)
        assessed_growth = sum(1 for cid in c_ids if cid in latest_growth)
        assessed_nut = sum(1 for cid in c_ids if cid in latest_nut)
        growth_flagged = sum(
            1 for cid in c_ids if cid in latest_growth and latest_growth[cid].overall_status in ("moderate_concern", "severe_concern")
        )
        nut_flagged = sum(
            1 for cid in c_ids if cid in latest_nut and latest_nut[cid].risk_level in ("moderate", "high")
        )
        hb_flagged = sum(
            1 for cid in c_ids if cid in latest_hb and latest_hb[cid].screening_status != "within_reference"
        )
        c_followups = [f for f in follow_ups if f.child_id in c_ids]
        fu_completed = sum(1 for f in c_followups if f.status in ("completed", "referred"))
        fu_rate = round((fu_completed / len(c_followups)) * 100, 1) if c_followups else 100.0
        coverage = round((monitored / n_reg) * 100, 1)

        row = {
            "centre_code": centre.code,
            "centre_name": centre.name,
            "centre_type": centre.centre_type,
            "district": centre.district,
            "registered_count": n_reg,
            "monthly_coverage_pct": coverage,
            "growth_completion_pct": round((assessed_growth / n_reg) * 100, 1),
            "nutrition_completion_pct": round((assessed_nut / n_reg) * 100, 1),
            "followup_completion_pct": fu_rate,
            "growth_flags_count": growth_flagged,
            "nutrition_flags_count": nut_flagged,
            "anemia_flags_count": hb_flagged,
        }
        centre_rows.append(row)

        if coverage < 80 or (growth_flagged + nut_flagged) >= 2:
            areas_needing_monitoring.append({
                "centre_name": centre.name,
                "district": centre.district,
                "indicator": "Coverage & Flag Concentration",
                "detail": f"{coverage}% monthly monitoring coverage; {growth_flagged} growth and {nut_flagged} nutrition screening flags in current cohort (n={n_reg}).",
            })

    age_dist = defaultdict(int)
    for c in children:
        age_dist[_age_group(c.date_of_birth, today)] += 1

    return {
        "privacy_notice": "Aggregate centre-level statistics only. No personally identifiable child information is exposed.",
        "statistical_caveat": (
            f"Prototype cohort size is n={len(children)} fictional records; indicators highlight operational monitoring priority "
            "and do not establish population-wide clinical prevalence."
        ),
        "total_centres": len(centre_rows),
        "total_cohort": len(children),
        "centre_coverage": centre_rows,
        "age_distribution": [
            {"age_group": grp, "count": age_dist.get(grp, 0)}
            for grp in ("0–2 yrs", "2–5 yrs", "5–12 yrs", "12–18 yrs")
        ],
        "areas_needing_monitoring": areas_needing_monitoring,
    }


@router.post("/demo/reset")
def reset_demo_data(
    current_user: User = Depends(require_roles("administrator")),
    db: Session = Depends(get_db),
):
    """Reset the database to clean seeded demo records (Administrator only)."""
    summary = reset_and_reseed_database(db)
    return {"message": "Demo dataset reset successfully.", **summary}
