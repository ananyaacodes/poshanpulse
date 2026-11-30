import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BookHeart,
  CheckCircle2,
  GraduationCap,
  Printer,
  TrendingDown,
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
import { Button, Card, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { apiRequest } from "@/services/api";
import { ChildSummary } from "@/types";

// ─── API response types ───────────────────────────────────────────────────────

interface DashboardResponse {
  kpis: {
    total_registered_children: number;
    children_monitored_this_month: number;
    children_requiring_followup: number;
    growth_assessments_completed: number;
    nutrition_assessments_completed: number;
    pending_assessments: number;
    follow_ups_due: number;
  };
  charts: {
    monthly_growth_activity: Array<{ month: string; measurements: number; flagged: number }>;
    nutrition_risk_distribution: Array<{ name: string; value: number; key: string }>;
    centre_overview: Array<{ centre: string; registered: number; monitored_month: number; attention: number }>;
  };
}

interface CommunityResponse {
  centre_coverage: Array<{
    centre_code: string;
    centre_name: string;
    district: string;
    registered_count: number;
    monthly_coverage_pct: number;
    growth_flags_count: number;
    nutrition_flags_count: number;
    anemia_flags_count: number;
  }>;
}

interface ChildrenListResponse {
  items: ChildSummary[];
  total: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GROWTH_STATUS_COLORS: Record<string, string> = {
  normal: "#10B981",
  underweight: "#D97706",
  stunted: "#0284C7",
  wasted: "#E11D48",
  overweight: "#7C3AED",
  "mildly underweight": "#FBBF24",
};

const RISK_COLORS: Record<string, string> = {
  low: "#10B981",
  moderate: "#D97706",
  high: "#E11D48",
  pending: "#94A3B8",
};

const AGE_GROUPS = ["All Ages", "0-6 months", "6-12 months", "1-3 years", "3-5 years", "5-10 years", "10+ years"];

function ageGroupMatch(ageMonths: number, group: string): boolean {
  if (group === "All Ages") return true;
  if (group === "0-6 months") return ageMonths < 6;
  if (group === "6-12 months") return ageMonths >= 6 && ageMonths < 12;
  if (group === "1-3 years") return ageMonths >= 12 && ageMonths < 36;
  if (group === "3-5 years") return ageMonths >= 36 && ageMonths < 60;
  if (group === "5-10 years") return ageMonths >= 60 && ageMonths < 120;
  if (group === "10+ years") return ageMonths >= 120;
  return true;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ElementType;
  tone: string;
}) {
  return (
    <Card className="p-4 transition hover:border-slate-300">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[#0F2942]">{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function TeacherDashboardPage() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [community, setCommunity] = useState<CommunityResponse | null>(null);
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated] = useState(() => new Date());

  // Filters
  const [centreFilter, setCentreFilter] = useState<string>("all");
  const [ageGroupFilter, setAgeGroupFilter] = useState<string>("All Ages");

  // ── Data fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [dash, comm, childList] = await Promise.all([
          apiRequest<DashboardResponse>("/analytics/dashboard"),
          apiRequest<CommunityResponse>("/analytics/community"),
          apiRequest<ChildrenListResponse>("/children?page=1&page_size=200"),
        ]);
        if (active) {
          setDashboard(dash);
          setCommunity(comm);
          setChildren(childList.items ?? []);
        }
      } catch {
        // gracefully fail — show partial data
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  // ── Derived / Filtered data ───────────────────────────────────────────────

  const centrenames = useMemo<string[]>(() => {
    const names = Array.from(new Set(children.map((c) => c.centre_name).filter(Boolean)));
    return names.sort();
  }, [children]);

  const filteredChildren = useMemo<ChildSummary[]>(() => {
    return children.filter((c) => {
      const centreOk = centreFilter === "all" || c.centre_name === centreFilter;
      const ageOk = ageGroupMatch(c.age_months, ageGroupFilter);
      return centreOk && ageOk;
    });
  }, [children, centreFilter, ageGroupFilter]);

  // Class-summary KPIs from filtered children
  const totalStudents = filteredChildren.length;

  const goodNutritionCount = filteredChildren.filter(
    (c) => c.latest_nutrition_risk === "low" && c.latest_growth_status === "normal"
  ).length;
  const goodNutritionPct = totalStudents ? Math.round((goodNutritionCount / totalStudents) * 100) : 0;

  const needsFollowupCount = filteredChildren.filter(
    (c) => c.monitoring_status === "attention_needed" || c.monitoring_status === "under_follow_up"
  ).length;
  const needsFollowupPct = totalStudents ? Math.round((needsFollowupCount / totalStudents) * 100) : 0;

  const anemiaRiskCount = filteredChildren.filter(
    (c) => c.latest_anemia_status && c.latest_anemia_status !== "normal" && c.latest_anemia_status !== ""
  ).length;
  const anemiaRiskPct = totalStudents ? Math.round((anemiaRiskCount / totalStudents) * 100) : 0;

  // Nutrition risk distribution (horizontal bar)
  const nutritionRiskData = useMemo(() => {
    const counts: Record<string, number> = { low: 0, moderate: 0, high: 0, pending: 0 };
    filteredChildren.forEach((c) => {
      const r = c.latest_nutrition_risk || "pending";
      if (r in counts) counts[r]++;
      else counts.pending++;
    });
    return [
      { name: "Low Risk", count: counts.low, fill: RISK_COLORS.low },
      { name: "Moderate Risk", count: counts.moderate, fill: RISK_COLORS.moderate },
      { name: "High Risk", count: counts.high, fill: RISK_COLORS.high },
      { name: "Pending", count: counts.pending, fill: RISK_COLORS.pending },
    ].filter((d) => d.count > 0);
  }, [filteredChildren]);

  // Growth status distribution (pie)
  const growthStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredChildren.forEach((c) => {
      const s = c.latest_growth_status || "pending";
      counts[s] = (counts[s] || 0) + 1;
    });
    return Object.entries(counts).map(([status, value]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value,
      status,
    }));
  }, [filteredChildren]);

  // Top concerns: not normal growth AND moderate/high nutrition risk
  const topConcerns = useMemo<ChildSummary[]>(() => {
    return filteredChildren
      .filter(
        (c) =>
          c.latest_growth_status !== "normal" &&
          (c.latest_nutrition_risk === "high" || c.latest_nutrition_risk === "moderate")
      )
      .slice(0, 20);
  }, [filteredChildren]);

  // ── Rendering ─────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-4">
      {/* ── Page Header ──────────────────────────────────────────────── */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F2942]">
              Class &amp; Centre Nutrition Overview
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Aggregated growth, nutrition risk, and monitoring trends for school staff &amp; healthcare professionals.
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Last updated: {lastUpdated.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="print:hidden"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            Print Report
          </Button>
        </div>
      </div>

      {/* ── Filters ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          <label htmlFor="centre-filter" className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Centre:
          </label>
          <select
            id="centre-filter"
            value={centreFilter}
            onChange={(e) => setCentreFilter(e.target.value)}
            className="bg-transparent text-xs font-semibold text-[#0F2942] focus:outline-none"
          >
            <option value="all">All Centres</option>
            {centrenames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
          <label htmlFor="age-filter" className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Age Group:
          </label>
          <select
            id="age-filter"
            value={ageGroupFilter}
            onChange={(e) => setAgeGroupFilter(e.target.value)}
            className="bg-transparent text-xs font-semibold text-[#0F2942] focus:outline-none"
          >
            {AGE_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {(centreFilter !== "all" || ageGroupFilter !== "All Ages") && (
          <button
            onClick={() => {
              setCentreFilter("all");
              setAgeGroupFilter("All Ages");
            }}
            className="text-xs font-medium text-[#0D9488] underline"
          >
            Clear filters
          </button>
        )}

        <StatusBadge tone="sky">
          {totalStudents} student{totalStudents !== 1 ? "s" : ""} shown
        </StatusBadge>
      </div>

      {/* ── Class Summary KPIs ───────────────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">
          Class Summary
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Total Students"
            value={totalStudents}
            sub="In current filter selection"
            icon={Users}
            tone="text-[#0D9488] bg-teal-50"
          />
          <KpiCard
            label="Good Nutrition"
            value={`${goodNutritionPct}%`}
            sub={`${goodNutritionCount} children – low risk & normal growth`}
            icon={CheckCircle2}
            tone="text-[#10B981] bg-emerald-50"
          />
          <KpiCard
            label="Needs Follow-up"
            value={`${needsFollowupPct}%`}
            sub={`${needsFollowupCount} children flagged for attention`}
            icon={AlertTriangle}
            tone="text-[#D97706] bg-amber-50"
          />
          <KpiCard
            label="Anemia Risk"
            value={`${anemiaRiskPct}%`}
            sub={`${anemiaRiskCount} children with abnormal Hb status`}
            icon={TrendingDown}
            tone="text-[#E11D48] bg-rose-50"
          />
        </div>
      </section>

      {/* ── Charts Row 1 ─────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Nutrition Risk Distribution – Horizontal Bar */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">Nutrition Status Distribution</h3>
          <p className="mb-4 text-xs text-slate-500">
            Count of children by nutrition risk level (latest assessment)
          </p>
          {nutritionRiskData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">
              No nutrition data available for selected filters.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nutritionRiskData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => [value, "Children"]} />
                  <Bar dataKey="count" name="Children" radius={[0, 6, 6, 0]}>
                    {nutritionRiskData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Growth Status Overview – Pie */}
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">Growth Status Overview</h3>
          <p className="mb-4 text-xs text-slate-500">
            WHO LMS classification distribution (latest measurement)
          </p>
          {growthStatusData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">
              No growth data available for selected filters.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={growthStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {growthStatusData.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={GROWTH_STATUS_COLORS[entry.status] ?? "#94A3B8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* ── Top Concerns Table ───────────────────────────────────────── */}
      <Card className="overflow-hidden border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#D97706]" />
            <div>
              <h2 className="text-base font-bold text-[#0F2942]">Top Concerns</h2>
              <p className="text-xs text-slate-600">
                Children with abnormal growth status AND moderate/high nutrition risk
              </p>
            </div>
          </div>
          <StatusBadge tone="amber">{topConcerns.length} children</StatusBadge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Growth Status</th>
                <th className="px-4 py-3">Nutrition Risk</th>
                <th className="px-4 py-3 text-right print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topConcerns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <BookHeart className="h-8 w-8 text-slate-300" />
                      <p>No critical concerns found for the selected filters. Great news!</p>
                    </div>
                  </td>
                </tr>
              ) : (
                topConcerns.map((child) => (
                  <tr key={child.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0F2942]">{child.full_name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{child.child_uid}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {child.age_months < 12
                        ? `${child.age_months}mo`
                        : `${Math.floor(child.age_months / 12)}y ${child.age_months % 12}mo`}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{child.centre_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize"
                        style={{
                          background: `${GROWTH_STATUS_COLORS[child.latest_growth_status] ?? "#94A3B8"}22`,
                          color: GROWTH_STATUS_COLORS[child.latest_growth_status] ?? "#64748B",
                        }}
                      >
                        {child.latest_growth_status || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize"
                        style={{
                          background: `${RISK_COLORS[child.latest_nutrition_risk] ?? "#94A3B8"}22`,
                          color: RISK_COLORS[child.latest_nutrition_risk] ?? "#64748B",
                        }}
                      >
                        {child.latest_nutrition_risk || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right print:hidden">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/app/children/${child.id}`)}
                      >
                        View Profile
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Centre Comparison Chart ──────────────────────────────────── */}
      {community && community.centre_coverage.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">Centre Comparison</h3>
          <p className="mb-4 text-xs text-slate-500">
            Per-centre monitoring coverage (%) and children needing attention
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={community.centre_coverage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="centre_name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="monthly_coverage_pct"
                  name="Monthly Coverage %"
                  fill="#0D9488"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="nutrition_flags_count"
                  name="Nutrition Flags"
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="anemia_flags_count"
                  name="Anemia Flags"
                  fill="#E11D48"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* ── Monthly Progress Trend (from dashboard) ──────────────────── */}
      {dashboard && dashboard.charts.monthly_growth_activity.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#0F2942]">Monthly Progress Trend</h3>
          <p className="mb-4 text-xs text-slate-500">
            Total monitoring measurements logged vs flagged cases over the last 6 months
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.charts.monthly_growth_activity}>
                <defs>
                  <linearGradient id="colorMeasurements" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorFlagged" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E11D48" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#E11D48" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "11px" }} />
                <Area
                  type="monotone"
                  dataKey="measurements"
                  name="Total Measurements"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fill="url(#colorMeasurements)"
                />
                <Area
                  type="monotone"
                  dataKey="flagged"
                  name="Flagged Cases"
                  stroke="#E11D48"
                  strokeWidth={2}
                  fill="url(#colorFlagged)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* ── Print footer ─────────────────────────────────────────────── */}
      <div className="hidden print:block border-t border-slate-200 pt-4 text-center text-xs text-slate-400">
        PoshanPulse — Class &amp; Centre Nutrition Overview — Printed{" "}
        {new Date().toLocaleString()} — Confidential
      </div>
    </div>
  );
}
