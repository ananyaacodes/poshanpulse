import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookHeart,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  HandHeart,
  HeartPulse,
  IndianRupee,
  Lock,
  Plus,
  Smartphone,
  Stethoscope,
  Syringe,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, Card, EmptyState, Modal, Skeleton, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { cacheMeta, getCachedMeta } from "@/services/offlineDb";
import { AnonymousDonationSummary } from "@/types";

interface DashboardResponse {
  kpis: {
    total_registered_children: number;
    children_monitored_this_month: number;
    children_requiring_followup: number;
    growth_assessments_completed: number;
    nutrition_assessments_completed: number;
    pending_assessments: number;
    follow_ups_due: number;
    mcp_cards_count?: number;
    vaccines_given_count?: number;
    vaccines_due_or_overdue_count?: number;
    maternal_blood_flags_count?: number;
    donations_total_amount_inr?: number;
    donations_count?: number;
  };
  charts: {
    monthly_growth_activity: Array<{ month: string; measurements: number; flagged: number }>;
    nutrition_risk_distribution: Array<{ name: string; value: number; key: string }>;
    age_group_distribution: Array<{ age_group: string; children: number }>;
    assessment_completion_rate: Array<{ module: string; completed: number; pending: number; rate: number }>;
    followup_status: Array<{ status: string; count: number }>;
    centre_overview: Array<{ centre: string; registered: number; monitored_month: number; attention: number }>;
  };
  children_needing_attention: Array<{
    child_id: number;
    child_uid: string;
    child_name: string;
    centre: string;
    flagged_assessment: string;
    reason: string;
    priority: string;
    recommended_next_action: string;
  }>;
  recent_activity: Array<{
    id: number;
    child_id: number | null;
    action: string;
    entity_type: string;
    actor_name: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
}

const RISK_COLORS: Record<string, string> = {
  low: "#10B981",
  moderate: "#D97706",
  high: "#E11D48",
  pending: "#94A3B8",
};

export function DashboardPage() {
  const { t } = useI18n();
  const { isOnline } = useSync();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [donations, setDonations] = useState<AnonymousDonationSummary | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);
  const [donorName, setDonorName] = useState("");
  const [donorContact, setDonorContact] = useState("");
  const [upiReference, setUpiReference] = useState("");
  const [donateAmount, setDonateAmount] = useState("500");
  const [donatePurpose, setDonatePurpose] = useState("Maternal Iron & Calcium Medications");
  const [donating, setDonating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (isOnline) {
          const [res, donRes] = await Promise.all([
            apiRequest<DashboardResponse>("/analytics/dashboard"),
            apiRequest<AnonymousDonationSummary>("/donations/summary").catch(() => null),
          ]);
          if (active) {
            setData(res);
            if (donRes) setDonations(donRes);
            await cacheMeta("dashboard", res);
          }
        } else {
          const cached = await getCachedMeta<DashboardResponse>("dashboard");
          if (active && cached) setData(cached);
        }
      } catch {
        const cached = await getCachedMeta<DashboardResponse>("dashboard");
        if (active && cached) setData(cached);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isOnline]);

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(donateAmount);
    if (!donorName.trim() || !donorContact.trim()) {
      addToast("Missing Details", "Please provide your name and contact details (kept anonymous).", "error");
      return;
    }
    if (!amt || amt <= 0) {
      addToast("Invalid Amount", "Please enter a valid donation amount.", "error");
      return;
    }
    setDonating(true);
    try {
      const updated = await apiRequest<AnonymousDonationSummary>("/donations", {
        method: "POST",
        body: JSON.stringify({
          donor_name: donorName.trim(),
          donor_contact: donorContact.trim(),
          payment_method: "UPI",
          upi_reference: upiReference.trim(),
          amount_inr: amt,
          purpose: donatePurpose,
        }),
      });
      setDonations(updated);
      setDonateOpen(false);
      setDonorName("");
      setDonorContact("");
      setUpiReference("");
      setDonateAmount("500");
      addToast("UPI Donation Recorded", `₹${amt.toLocaleString("en-IN")} received via UPI (kept anonymous).`, "success");
    } catch (err) {
      addToast("Donation Failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setDonating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={<Activity className="h-6 w-6" />}
        title="Dashboard unavailable offline"
        description="Connect to the server at least once to cache analytics locally."
      />
    );
  }

  const { kpis, charts } = data;
  const kpiCards = [
    {
      label: t("dash.totalChildren"),
      value: kpis.total_registered_children,
      sub: "Active digital health records",
      icon: Users,
      tone: "text-[#0D9488] bg-teal-50",
    },
    {
      label: t("dash.monitoredMonth"),
      value: kpis.children_monitored_this_month,
      sub: `${kpis.total_registered_children ? Math.round((kpis.children_monitored_this_month / kpis.total_registered_children) * 100) : 0}% monthly coverage`,
      icon: Activity,
      tone: "text-[#0284C7] bg-sky-50",
    },
    {
      label: t("dash.requiringFollowup"),
      value: kpis.children_requiring_followup,
      sub: "Open screening flags or tasks",
      icon: AlertTriangle,
      tone: "text-[#E11D48] bg-rose-50",
    },
    {
      label: t("dash.growthDone"),
      value: kpis.growth_assessments_completed,
      sub: "WHO LMS evaluations logged",
      icon: CheckCircle2,
      tone: "text-[#10B981] bg-emerald-50",
    },
    {
      label: t("dash.nutritionDone"),
      value: kpis.nutrition_assessments_completed,
      sub: "Explainable diet & risk reviews",
      icon: BookHeart,
      tone: "text-[#0D9488] bg-teal-50",
    },
    {
      label: t("dash.pendingAssess"),
      value: kpis.pending_assessments,
      sub: "Missing growth or nutrition check",
      icon: Clock,
      tone: "text-[#D97706] bg-amber-50",
    },
    {
      label: t("dash.followupsDue"),
      value: kpis.follow_ups_due,
      sub: "Due within 7 days or overdue",
      icon: CalendarClock,
      tone: "text-[#E11D48] bg-rose-50",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("dash.title")}</h1>
          <p className="mt-0.5 text-sm text-slate-600">{t("dash.subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/app/mcp-card")}>
            <Syringe className="h-4 w-4 text-[#0D9488]" />
            MCP Card &amp; Vaccines
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/app/growth")}>
            <Activity className="h-4 w-4 text-[#0D9488]" />
            {t("btn.recordGrowth")}
          </Button>
          <Button size="sm" onClick={() => navigate("/app/children?register=1")}>
            <Plus className="h-4 w-4" />
            {t("btn.registerChild")}
          </Button>
        </div>
      </div>

      {/* 7 Real DB-Calculated Statistic Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="p-4 transition hover:border-slate-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{c.label}</p>
                  <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[#0F2942]">{c.value}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{c.sub}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Mother & Child Protection (MCP) Card & Immunizations Summary */}
      <Card className="border-teal-200/80 bg-gradient-to-r from-teal-50/60 via-white to-sky-50/50 p-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F2942]">
                Mother &amp; Child Protection (MCP) Card &amp; Birth Immunizations
              </h2>
              <p className="text-xs text-slate-600">
                Tracks early pregnancy history, BP, Diabetes &amp; Urine tests, Iron &amp; Calcium medications, child nutrition, and core vaccines (BCG, Pentavalent, OPV, MR).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-center">
              <div className="text-[10px] text-slate-500">MCP Cards</div>
              <div className="text-sm font-extrabold text-[#0F2942]">{kpis.mcp_cards_count ?? 0}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-center">
              <div className="text-[10px] text-slate-500">Vaccines Given</div>
              <div className="text-sm font-extrabold text-emerald-700">{kpis.vaccines_given_count ?? 0}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-center">
              <div className="text-[10px] text-slate-500">Due / Overdue</div>
              <div className="text-sm font-extrabold text-amber-700">{kpis.vaccines_due_or_overdue_count ?? 0}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-center">
              <div className="text-[10px] text-slate-500">BP / Diabetes Flags</div>
              <div className="text-sm font-extrabold text-rose-700">{kpis.maternal_blood_flags_count ?? 0}</div>
            </div>
            <Button size="sm" onClick={() => navigate("/app/mcp-card")}>
              Open MCP Cards
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Government Doctor Visits (Twice a Week) & Anonymous Donations */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Twice-a-week Government Doctor Schedule */}
        <Card className="border-sky-200/80 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F2942]">
                  Government Doctor Visits (Twice a Week)
                </h2>
                <p className="text-xs text-slate-500">
                  Two dedicated clinic visits per week — one for mothers and one for children.
                </p>
              </div>
            </div>
            <StatusBadge tone="sky">2x / Week</StatusBadge>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#0F2942]">
                <CalendarDays className="h-4 w-4 text-[#0284C7]" />
                Visit 1: Mother Care Day
              </div>
              <p className="mt-1 font-semibold text-[#0284C7]">Every Tuesday • 10:00 AM – 2:00 PM</p>
              <p className="mt-1 text-slate-600">
                Antenatal BP &amp; Diabetes checks, Iron &amp; Calcium medications (for low Hb / bone issues), and Td vaccines.
              </p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#0F2942]">
                <CalendarDays className="h-4 w-4 text-[#0D9488]" />
                Visit 2: Child Care Day
              </div>
              <p className="mt-1 font-semibold text-[#0D9488]">Every Friday • 10:00 AM – 2:00 PM</p>
              <p className="mt-1 text-slate-600">
                BCG, Pentavalent, OPV &amp; MR vaccinations, growth monitoring, and child nutrition checkups.
              </p>
            </div>
          </div>
        </Card>

        {/* Anonymous Community Donations */}
        <Card className="border-emerald-200/80 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <HandHeart className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F2942]">
                  Anonymous Support &amp; Donations
                </h2>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  Donor names &amp; contacts are collected privately and never revealed publicly. Pay via UPI.
                </p>
              </div>
            </div>
            <Button size="sm" onClick={() => setDonateOpen(true)}>
              <Plus className="h-4 w-4" />
              Donate Anonymously
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-500">
                <IndianRupee className="h-3.5 w-3.5 text-emerald-700" />
                Total Money Collected
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#0F2942]">
                ₹{(donations?.total_amount_inr ?? kpis.donations_total_amount_inr ?? 0).toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-semibold uppercase text-slate-500">
                Total Donations Count
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#0F2942]">
                {donations?.donation_count ?? kpis.donations_count ?? 0}
              </div>
              <div className="text-[11px] text-slate-500">100% anonymous contributions</div>
            </div>
          </div>

          {donations && donations.by_purpose.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {donations.by_purpose.map((p) => (
                <span
                  key={p.purpose}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-700"
                >
                  {p.purpose}: ₹{p.amount_inr.toLocaleString("en-IN")} ({p.count})
                </span>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Priority Attention Section */}
      <Card className="overflow-hidden border-rose-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#E11D48]" />
            <div>
              <h2 className="text-base font-bold text-[#0F2942]">{t("dash.attentionTitle")}</h2>
              <p className="text-xs text-slate-600">
                Prioritized from verified WHO growth, nutrition rules, and hemoglobin screening thresholds.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/app/alerts")}>
            Manage All Alerts
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Child</th>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Flagged Assessment</th>
                <th className="px-4 py-3">Reason for Flag</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Recommended Next Action</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.children_needing_attention.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No open screening flags requiring immediate attention.
                  </td>
                </tr>
              ) : (
                data.children_needing_attention.map((row) => (
                  <tr key={`${row.child_id}-${row.flagged_assessment}`} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0F2942]">{row.child_name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{row.child_uid}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.centre}</td>
                    <td className="px-4 py-3 font-medium text-[#0F2942]">{row.flagged_assessment}</td>
                    <td className="max-w-xs px-4 py-3 text-slate-600">{row.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(row.priority)}>{row.priority.toUpperCase()}</StatusBadge>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-600">{row.recommended_next_action}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/app/children/${row.child_id}`)}
                      >
                        {t("dash.openProfile")}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 6 Interactive Charts Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Monthly Growth Monitoring Activity */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">1. Monthly Growth Monitoring Activity</h3>
          <p className="mb-3 text-xs text-slate-500">Measurements logged vs flagged indicators (6-month trend)</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthly_growth_activity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="measurements" name="Total Measurements" stroke="#0D9488" fill="#CCFBF1" strokeWidth={2} />
                <Area type="monotone" dataKey="flagged" name="Flagged Cases" stroke="#E11D48" fill="#FFE4E6" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 2. Nutrition Risk Distribution */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">2. Nutrition Risk Distribution</h3>
          <p className="mb-3 text-xs text-slate-500">Latest explainable nutrition risk classification per child</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.nutrition_risk_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {charts.nutrition_risk_distribution.map((entry) => (
                    <Cell key={entry.key} fill={RISK_COLORS[entry.key] || "#94A3B8"} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 3. Age Group Distribution */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">3. Age Group Distribution</h3>
          <p className="mb-3 text-xs text-slate-500">Enrolled Anganwadi (0–5 yrs) and School (5–18 yrs) cohorts</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.age_group_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="age_group" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="children" name="Registered Children" fill="#0284C7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 4. Assessment Completion Rate */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">4. Assessment Completion Rate (%)</h3>
          <p className="mb-3 text-xs text-slate-500">Module coverage across authorized children</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.assessment_completion_rate} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <YAxis dataKey="module" type="category" width={75} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="rate" name="Completion %" fill="#0D9488" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 5. Follow-up Status */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">5. Follow-up Status Breakdown</h3>
          <p className="mb-3 text-xs text-slate-500">Active, pending, referred, and completed care tasks</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.followup_status}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Follow-ups" fill="#D97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 6. Centre-wise Monitoring Overview */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">6. Centre-wise Monitoring Overview</h3>
          <p className="mb-3 text-xs text-slate-500">Registered vs monitored this month vs needing attention</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.centre_overview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="centre" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="registered" name="Registered" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="monitored_month" name="Monitored (Month)" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="attention" name="Attention" fill="#E11D48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Activity Feed */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-[#0D9488]" />
          <h3 className="text-sm font-bold text-[#0F2942]">{t("dash.recentActivity")}</h3>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {data.recent_activity.map((act) => (
            <div
              key={act.id}
              onClick={() => act.child_id && navigate(`/app/children/${act.child_id}`)}
              className={`rounded-xl border border-slate-200 p-3 text-xs ${
                act.child_id ? "cursor-pointer hover:border-[#0D9488]/50 hover:bg-slate-50" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0F2942]">{act.action.replace(/_/g, " ")}</span>
                <span className="text-[10px] text-slate-400">
                  {new Date(act.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-slate-600">By {act.actor_name}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Anonymous Donation Modal (via UPI) */}
      <Modal
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
        title="Support via UPI (Kept Anonymous)"
        subtitle="Provide your name & contact details for internal verification — your identity is never revealed publicly."
      >
        <form onSubmit={handleDonateSubmit} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Full Name (Kept Anonymous) *</label>
              <input
                type="text"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="e.g., Rahul Sharma"
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Contact Details (Phone / Email) *</label>
              <input
                type="text"
                required
                value={donorContact}
                onChange={(e) => setDonorContact(e.target.value)}
                placeholder="+91-98765... or email"
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Amount (₹ INR) *</label>
              <input
                type="number"
                min={1}
                step="1"
                required
                value={donateAmount}
                onChange={(e) => setDonateAmount(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Support Purpose</label>
              <select
                value={donatePurpose}
                onChange={(e) => setDonatePurpose(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                <option value="Maternal Iron & Calcium Medications">Maternal Iron &amp; Calcium Medications</option>
                <option value="Child Nutrition & Take-Home Rations">Child Nutrition &amp; Take-Home Rations</option>
                <option value="MCP Card & Immunization Support">MCP Card &amp; Immunization Support</option>
                <option value="Anganwadi Health Camp Supplies">Anganwadi Health Camp Supplies</option>
              </select>
            </div>
          </div>

          {/* UPI Payment Box */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-[#0F2942]">
                <Smartphone className="h-4 w-4 text-[#0D9488]" />
                Payment Term: UPI (Scan QR or Use UPI App)
              </div>
              <StatusBadge tone="teal">UPI Only</StatusBadge>
            </div>
            <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row">
              <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
                <img
                  src={`${import.meta.env.BASE_URL}upi-qr.jpg`}
                  alt="Scan UPI QR Code to Donate"
                  className="h-36 w-36 rounded object-contain"
                />
              </div>
              <div className="flex-1 space-y-2 text-center sm:text-left">
                <div>
                  <div className="text-[11px] font-bold text-[#0F2942]">Scan QR with any UPI App</div>
                  <div className="text-[10px] text-slate-500">GPay • PhonePe • Paytm • BHIM • FamApp</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Official UPI ID</div>
                  <div className="font-mono text-xs font-bold text-[#0F2942]">
                    {donations?.upi_handle || "9531620677@upi"}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => {
                      const upi = donations?.upi_handle || "9531620677@upi";
                      navigator.clipboard?.writeText(upi);
                      addToast("UPI ID Copied", `${upi} copied to clipboard.`, "info");
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-[#0F2942] hover:bg-slate-100"
                  >
                    <Copy className="h-3 w-3" />
                    Copy UPI
                  </button>
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(donations?.upi_handle || "9531620677@upi")}&pn=POSHANPULSE&am=${encodeURIComponent(donateAmount || "500")}&cu=INR`}
                    className="inline-flex items-center rounded bg-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F766E]"
                  >
                    Pay in UPI App
                  </a>
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Your UPI ID or Transaction UTR Reference (Optional)
              </label>
              <input
                type="text"
                value={upiReference}
                onChange={(e) => setUpiReference(e.target.value)}
                placeholder="e.g., name@okaxis or 12-digit UTR"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3"
              />
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
            <Lock className="mr-1 inline h-3.5 w-3.5" />
            Privacy guarantee: Your name, contact details, and UPI ID are kept strictly private and are never revealed on the dashboard—only total money and donation count are displayed.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDonateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={donating}>
              Confirm UPI Donation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
