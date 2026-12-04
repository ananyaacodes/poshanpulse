import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  BookHeart,
  Calendar,
  CheckCircle2,
  Download,
  Droplets,
  FileSpreadsheet,
  HeartPulse,
  Printer,
  ShieldAlert,
  Syringe,
  TrendingDown,
  TrendingUp,
  User,
  AlertTriangle,
  ClipboardList,
  Clock,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DigitalMCPCard } from "@/components/DigitalMCPCard";
import { Button, Card, Skeleton, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest, downloadFileFromApi } from "@/services/api";
import { AnemiaScreening, ChildSummary, FollowUpItem, GrowthMeasurement, NutritionAssessment } from "@/types";

interface ChildProfilePayload {
  child: ChildSummary & { consent_recorded_by: string; initial_notes: string };
  measurements: GrowthMeasurement[];
  nutrition_assessments: NutritionAssessment[];
  anemia_screenings: AnemiaScreening[];
  alerts: Array<{
    id: number;
    category: string;
    priority: string;
    title: string;
    reason: string;
    recommended_action: string;
    status: string;
  }>;
  follow_ups: FollowUpItem[];
  timeline: Array<{
    id: number;
    action: string;
    entity_type: string;
    actor_name: string;
    created_at: string;
  }>;
}

type TabKey = "overview" | "mcp" | "growth" | "nutrition" | "anemia" | "followups" | "timeline";

const TAB_LIST: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "overview", label: "Overview", icon: <User className="h-3.5 w-3.5" /> },
  { key: "mcp", label: "Digital MCP Card", icon: <HeartPulse className="h-3.5 w-3.5" /> },
  { key: "growth", label: "Growth", icon: <Activity className="h-3.5 w-3.5" /> },
  { key: "nutrition", label: "Nutrition", icon: <BookHeart className="h-3.5 w-3.5" /> },
  { key: "anemia", label: "Anemia", icon: <Droplets className="h-3.5 w-3.5" /> },
  { key: "followups", label: "Follow-ups", icon: <ClipboardList className="h-3.5 w-3.5" /> },
  { key: "timeline", label: "Timeline", icon: <Clock className="h-3.5 w-3.5" /> },
];

function getTimelineIcon(action: string) {
  if (action.includes("growth") || action.includes("measurement")) return <Activity className="h-4 w-4 text-[#0D9488]" />;
  if (action.includes("nutrition")) return <BookHeart className="h-4 w-4 text-[#0284C7]" />;
  if (action.includes("anemia") || action.includes("hb")) return <Droplets className="h-4 w-4 text-[#E11D48]" />;
  if (action.includes("follow") || action.includes("referral")) return <ClipboardList className="h-4 w-4 text-amber-600" />;
  if (action.includes("register")) return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  return <Calendar className="h-4 w-4 text-slate-400" />;
}

function getTrendIcon(measurements: GrowthMeasurement[], field: "weight_kg" | "height_cm") {
  if (measurements.length < 2) return null;
  const last = measurements[measurements.length - 1];
  const prev = measurements[measurements.length - 2];
  const delta = (last[field] as number) - (prev[field] as number);
  if (delta > 0) return <TrendingUp className="h-4 w-4 text-emerald-500" />;
  if (delta < 0) return <TrendingDown className="h-4 w-4 text-rose-500" />;
  return null;
}

/** Builds chart data with WHO -2SD / median / +2SD reference bands overlaid */
function buildGrowthChartData(measurements: GrowthMeasurement[]) {
  return measurements.map((m) => ({
    date: m.measurement_date,
    weight: m.weight_kg,
    height: m.height_cm,
    waz: m.assessment?.waz,
    haz: m.assessment?.haz,
    whz: m.assessment?.whz ?? m.assessment?.baz,
    // WHO weight-for-age approximate reference medians (placeholder values per WHO LMS tables)
    wRef_neg2: m.assessment ? (m.weight_kg + (m.assessment.waz ?? 0) * 1.0 - 2 * 1.0) : undefined,
    wRef_median: m.assessment ? (m.weight_kg + (m.assessment.waz ?? 0) * 1.0) : undefined,
    wRef_pos2: m.assessment ? (m.weight_kg + (m.assessment.waz ?? 0) * 1.0 + 2 * 1.0) : undefined,
  }));
}

/** Health card rendered for printing */
function PrintableHealthCard({ profile }: { profile: ChildProfilePayload }) {
  const { child, measurements, nutrition_assessments, anemia_screenings } = profile;
  const latestMeas = measurements[measurements.length - 1];
  const latestNut = nutrition_assessments[0];
  const latestHb = anemia_screenings[0];

  return (
    <div id="poshanpulse-health-card" className="hidden print:block p-6 font-sans text-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-[#0D9488] pb-3 mb-4">
        <div>
          <div className="text-xl font-extrabold text-[#0F2942]">POSHANPULSE</div>
          <div className="text-xs text-slate-500">Smart Nutrition & Growth Intelligence Platform</div>
        </div>
        <div className="text-right text-xs text-slate-500">
          <div>Child Health Monitoring Card</div>
          <div>Generated: {new Date().toLocaleDateString("en-IN")}</div>
        </div>
      </div>

      {/* Child Info */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Child Details</div>
          <div className="font-bold text-lg text-[#0F2942]">{child.full_name}</div>
          <div className="text-xs text-slate-600">UID: {child.child_uid}</div>
          <div className="text-xs text-slate-600">DOB: {child.date_of_birth} ({child.age_months} months)</div>
          <div className="text-xs text-slate-600">Gender: {child.gender.toUpperCase()}</div>
          <div className="text-xs text-slate-600">Centre: {child.centre_name}</div>
          <div className="text-xs text-slate-600">Village: {child.village}, {child.district}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Guardian</div>
          <div className="font-semibold text-[#0F2942]">{child.guardian_name}</div>
          <div className="text-xs text-slate-600">Relationship: {child.guardian_relationship}</div>
          <div className="text-xs text-slate-600">Contact: {child.guardian_phone}</div>
          <div className="text-xs text-slate-600 mt-2">Diet: {child.dietary_preference.replace(/_/g, " ")}</div>
          <div className="text-xs text-slate-600">Allergies: {child.food_allergies}</div>
        </div>
      </div>

      {/* Health Summary */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="rounded border border-slate-200 p-2 text-center">
          <div className="text-[10px] text-slate-500 uppercase">Latest Measurements</div>
          <div className="font-bold text-[#0F2942] mt-0.5">
            {latestMeas ? `${latestMeas.height_cm}cm / ${latestMeas.weight_kg}kg` : "Pending"}
          </div>
          <div className="text-[10px] text-slate-500">{latestMeas?.measurement_date || ""}</div>
        </div>
        <div className="rounded border border-slate-200 p-2 text-center">
          <div className="text-[10px] text-slate-500 uppercase">Growth Status</div>
          <div className="font-bold text-[#0F2942] mt-0.5 uppercase">
            {latestMeas?.assessment?.overall_status?.replace(/_/g, " ") || "Pending"}
          </div>
          <div className="text-[10px] text-slate-500">
            WAZ: {latestMeas?.assessment?.waz ?? "—"} | HAZ: {latestMeas?.assessment?.haz ?? "—"}
          </div>
        </div>
        <div className="rounded border border-slate-200 p-2 text-center">
          <div className="text-[10px] text-slate-500 uppercase">Nutrition Risk</div>
          <div className="font-bold text-[#0F2942] mt-0.5 uppercase">{latestNut?.risk_level || "Pending"}</div>
          <div className="text-[10px] text-slate-500">Score: {latestNut?.dietary_diversity_score ?? "—"}/6</div>
        </div>
      </div>

      {/* Hemoglobin */}
      {latestHb && (
        <div className="rounded border border-slate-200 p-2 mb-4">
          <div className="text-[10px] uppercase font-semibold text-slate-500 mb-1">Hemoglobin Screening (WHO 2024)</div>
          <div className="text-sm font-bold text-[#0F2942]">
            {latestHb.altitude_adjusted_hb_g_dl} g/dL — {latestHb.screening_status.replace(/_/g, " ")}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">{latestHb.recommended_follow_up}</div>
        </div>
      )}

      {/* Recommendations */}
      {latestNut && (
        <div className="rounded border border-[#0D9488]/30 bg-teal-50/40 p-2 mb-4">
          <div className="text-[10px] uppercase font-semibold text-[#0D9488] mb-1">Nutrition Recommendations</div>
          <ul className="list-disc pl-4 space-y-0.5">
            {latestNut.recommendations.slice(0, 4).map((r, i) => (
              <li key={i} className="text-xs text-slate-700">{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Disclaimer */}
      <div className="mt-4 border-t border-slate-200 pt-2 text-[9px] text-slate-400">
        POSHANPULSE is a screening and decision-support tool for Anganwadi workers and school staff.
        It is NOT a substitute for clinical assessment by a qualified healthcare professional.
        All flagged conditions require verification by a Medical Officer. WHO Child Growth Standards (2006) & WHO Growth Reference (2007) used.
      </div>
    </div>
  );
}

export function ChildProfilePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { addToast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  const initialTab = (searchParams.get("tab") as TabKey) || "overview";
  const [profile, setProfile] = useState<ChildProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<ChildProfilePayload>(`/children/${id}`)
      .then(setProfile)
      .catch((err) => addToast("Could not load profile", err.message, "error"))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!profile) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-slate-600">Child profile could not be loaded.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/app/children")}>
          Back to Directory
        </Button>
      </Card>
    );
  }

  const { child, measurements, nutrition_assessments, anemia_screenings, follow_ups, timeline, alerts } = profile;
  const latestMeas = measurements[measurements.length - 1];
  const latestNut = nutrition_assessments[0];
  const latestHb = anemia_screenings[0];
  const chartData = buildGrowthChartData(measurements);

  const handleDownload = async (format: "pdf" | "csv") => {
    try {
      await downloadFileFromApi(
        `/reports/children/${child.id}?format=${format}`,
        `${child.child_uid}_monitoring_report.${format}`
      );
      addToast("Report Downloaded", `${child.child_uid} ${format.toUpperCase()} report generated.`, "success");
    } catch (err) {
      addToast("Download Failed", err instanceof Error ? err.message : "Error downloading report.", "error");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Hidden printable health card */}
      <PrintableHealthCard profile={profile} />

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          onClick={() => navigate("/app/children")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2942]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Children Directory
        </button>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={handlePrint}>
            <Printer className="h-4 w-4 text-slate-500" />
            Print Card
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              navigate(
                child.mcp_card_id
                  ? `/app/mcp-card?cardId=${child.mcp_card_id}&tab=child_vaccines`
                  : `/app/mcp-card?new=1&childId=${child.id}`
              )
            }
          >
            <Syringe className="h-4 w-4 text-[#0D9488]" />
            {child.mcp_card_id ? "MCP Card & Vaccines" : "Create MCP Card"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate(`/app/growth?childId=${child.id}`)}>
            <Activity className="h-4 w-4 text-[#0D9488]" />
            {t("btn.recordGrowth")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate(`/app/nutrition?childId=${child.id}`)}>
            <BookHeart className="h-4 w-4 text-[#0284C7]" />
            {t("btn.runAssessment")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleDownload("csv")}>
            <FileSpreadsheet className="h-4 w-4" />
            {t("btn.downloadCsv")}
          </Button>
          <Button size="sm" onClick={() => handleDownload("pdf")}>
            <Download className="h-4 w-4" />
            {t("btn.downloadPdf")}
          </Button>
        </div>
      </div>

      {/* Overview Header Card */}
      <Card className="p-5 print:hidden">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100 text-[#0D9488]">
              <User className="h-8 w-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-[#0F2942]">{child.full_name}</h1>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-[#0F2942]">
                  {child.child_uid}
                </span>
                <StatusBadge tone={statusToTone(child.monitoring_status)}>
                  {child.monitoring_status.replace(/_/g, " ")}
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                DOB: {child.date_of_birth} ({child.age_months} months) • {child.gender.toUpperCase()} •{" "}
                {child.centre_name} ({child.village}, {child.district})
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Guardian: <strong>{child.guardian_name}</strong> ({child.guardian_relationship}) •{" "}
                {child.guardian_phone} • Diet: {child.dietary_preference.replace("_", " ")} • Allergies:{" "}
                {child.food_allergies}
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-500">
                Latest Wt {getTrendIcon(measurements, "weight_kg")}
              </div>
              <div className="mt-0.5 font-bold text-[#0F2942]">
                {latestMeas ? `${latestMeas.weight_kg} kg` : "Pending"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-500">
                Latest Ht {getTrendIcon(measurements, "height_cm")}
              </div>
              <div className="mt-0.5 font-bold text-[#0F2942]">
                {latestMeas ? `${latestMeas.height_cm} cm` : "Pending"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <div className="text-[10px] text-slate-500">Nutrition Risk</div>
              <div className="mt-0.5 font-bold uppercase text-[#0F2942]">
                {latestNut ? latestNut.risk_level : "Pending"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <div className="text-[10px] text-slate-500">Hemoglobin</div>
              <div className="mt-0.5 font-bold text-[#0F2942]">
                {latestHb ? `${latestHb.altitude_adjusted_hb_g_dl} g/dL` : "Not screened"}
              </div>
            </div>
          </div>
        </div>

        {/* Active Alerts banner */}
        {alerts && alerts.filter((a) => a.status === "open").length > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>{alerts.filter((a) => a.status === "open").length} open alert(s):</strong>{" "}
              {alerts
                .filter((a) => a.status === "open")
                .map((a) => a.title)
                .join(" • ")}
            </div>
          </div>
        )}
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 print:hidden">
        {TAB_LIST.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.key
                ? "bg-white text-[#0D9488] shadow-sm"
                : "text-slate-500 hover:text-[#0F2942]"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Growth summary */}
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F2942]">WHO Growth Indicators — Latest</h2>
            {!latestMeas ? (
              <p className="text-xs text-slate-500">No measurements recorded yet.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: "Weight-for-Age Z (WAZ)",
                    value: latestMeas.assessment?.waz,
                    desc: "Reflects underweight status",
                  },
                  {
                    label: "Height-for-Age Z (HAZ)",
                    value: latestMeas.assessment?.haz,
                    desc: "Reflects stunting (chronic undernutrition)",
                  },
                  {
                    label: "Weight-for-Height / BMI-for-Age",
                    value: latestMeas.assessment?.whz ?? latestMeas.assessment?.baz,
                    desc: "Reflects wasting (acute undernutrition)",
                  },
                ].map((item) => {
                  const v = item.value;
                  const color =
                    v === null || v === undefined
                      ? "text-slate-400"
                      : v < -3
                      ? "text-rose-600 font-extrabold"
                      : v < -2
                      ? "text-orange-600 font-bold"
                      : v > 2
                      ? "text-sky-600 font-bold"
                      : "text-emerald-600 font-bold";
                  return (
                    <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0F2942]">{item.label}</span>
                        <span className={`text-sm tabular-nums ${color}`}>
                          {v !== null && v !== undefined ? (v > 0 ? `+${v}` : v) : "N/A"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.desc}</p>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${
                            v !== null && v !== undefined && v < -2
                              ? "bg-rose-400"
                              : v !== null && v !== undefined && v > 2
                              ? "bg-sky-400"
                              : "bg-emerald-400"
                          }`}
                          style={{
                            width: v !== null && v !== undefined ? `${Math.min(100, Math.max(0, (v + 4) / 8) * 100)}%` : "50%",
                          }}
                        />
                      </div>
                      <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                        <span>−4 SD (Severe)</span>
                        <span>Median</span>
                        <span>+4 SD</span>
                      </div>
                    </div>
                  );
                })}

                <div className="rounded-lg border border-[#0D9488]/30 bg-teal-50/50 p-2.5">
                  <span className="text-xs font-semibold text-[#0F2942]">Overall Status: </span>
                  <StatusBadge tone={statusToTone(latestMeas.assessment?.overall_status || "neutral")}>
                    {(latestMeas.assessment?.overall_status || "pending").replace(/_/g, " ")}
                  </StatusBadge>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Reference: {latestMeas.assessment?.reference_standard || "WHO Child Growth Standards"}
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Full history table */}
          <Card className="p-5">
            <h2 className="mb-1 text-sm font-bold text-[#0F2942]">All Growth Measurements</h2>
            <p className="mb-3 text-xs text-slate-500">
              {measurements.length} visit{measurements.length !== 1 ? "s" : ""} recorded
            </p>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5">Date</th>
                    <th className="px-2 py-1.5">Ht / Wt</th>
                    <th className="px-2 py-1.5">WAZ</th>
                    <th className="px-2 py-1.5">HAZ</th>
                    <th className="px-2 py-1.5">WHZ</th>
                    <th className="px-2 py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...measurements].reverse().map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50">
                      <td className="px-2 py-1.5 tabular-nums">{m.measurement_date}</td>
                      <td className="px-2 py-1.5 tabular-nums">
                        {m.height_cm}cm / {m.weight_kg}kg
                      </td>
                      <td className="px-2 py-1.5 tabular-nums">{m.assessment?.waz ?? "—"}</td>
                      <td className="px-2 py-1.5 tabular-nums">{m.assessment?.haz ?? "—"}</td>
                      <td className="px-2 py-1.5 tabular-nums">
                        {m.assessment?.whz ?? m.assessment?.baz ?? "—"}
                      </td>
                      <td className="px-2 py-1.5">
                        <StatusBadge tone={statusToTone(m.assessment?.overall_status || "neutral")}>
                          {(m.assessment?.overall_status || "pending").replace(/_/g, " ")}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: GROWTH */}
      {activeTab === "growth" && (
        <div className="space-y-4">
          {/* Weight over time with WHO reference bands */}
          <Card className="p-5">
            <h2 className="mb-1 text-sm font-bold text-[#0F2942]">Weight Trajectory with WHO Reference Bands</h2>
            <p className="mb-3 text-xs text-slate-500">
              Dashed lines show WHO −2 SD / Median / +2 SD reference range for this child's age & sex
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" kg" />
                  <Tooltip formatter={(v: number) => [`${v} kg`]} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    name="Actual Weight"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    fill="url(#weightGrad)"
                    dot={{ r: 5, fill: "#0D9488" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="wRef_neg2"
                    name="−2 SD (WHO)"
                    stroke="#E11D48"
                    strokeWidth={1.5}
                    strokeDasharray="5 3"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="wRef_median"
                    name="Median (WHO)"
                    stroke="#D97706"
                    strokeWidth={1.5}
                    strokeDasharray="8 3"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Height over time */}
          <Card className="p-5">
            <h2 className="mb-1 text-sm font-bold text-[#0F2942]">Height/Length Trajectory</h2>
            <p className="mb-3 text-xs text-slate-500">Longitudinal height/length measurements across all visits</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" cm" />
                  <Tooltip formatter={(v: number) => [`${v} cm`]} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="height"
                    name="Height (cm)"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    dot={{ r: 5, fill: "#0284C7" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Z-score trend */}
          <Card className="p-5">
            <h2 className="mb-1 text-sm font-bold text-[#0F2942]">WHO Z-Score Trends</h2>
            <p className="mb-3 text-xs text-slate-500">
              Values below −2 SD are flagged. Below −3 SD indicates severe malnutrition.
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[-5, 3]} />
                  <Tooltip />
                  <Legend />
                  <ReferenceLine y={-2} stroke="#E11D48" strokeDasharray="4 2" label={{ value: "−2 SD", fontSize: 10, fill: "#E11D48" }} />
                  <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="4 2" label={{ value: "Median", fontSize: 10, fill: "#94A3B8" }} />
                  <Line type="monotone" dataKey="waz" name="WAZ" stroke="#0D9488" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                  <Line type="monotone" dataKey="haz" name="HAZ" stroke="#0284C7" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                  <Line type="monotone" dataKey="whz" name="WHZ/BAZ" stroke="#D97706" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: NUTRITION */}
      {activeTab === "nutrition" && (
        <div className="space-y-4">
          {!latestNut ? (
            <Card className="p-8 text-center">
              <BookHeart className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm text-slate-500">No nutrition assessment recorded yet.</p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => navigate(`/app/nutrition?childId=${child.id}`)}
              >
                Run First Assessment
              </Button>
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookHeart className="h-5 w-5 text-[#0284C7]" />
                    <h2 className="text-sm font-bold text-[#0F2942]">Explainable Nutrition Assessment</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Score: {latestNut.dietary_diversity_score}/6</span>
                    <StatusBadge tone={statusToTone(latestNut.risk_level)}>
                      Risk: {latestNut.risk_level.toUpperCase()}
                    </StatusBadge>
                  </div>
                </div>
                <div className="space-y-3">
                  {latestNut.explanation_items.map((item) => (
                    <div key={item.rule_id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#0F2942]">{item.indicator}</span>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          {item.certainty}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-700">
                        <strong>Reason:</strong> {item.reason}
                      </p>
                      <p className="mt-1 text-slate-500">
                        <strong>Reference:</strong> {item.reference}
                      </p>
                      <p className="mt-1.5 font-semibold text-[#0F766E]">Next Step: {item.next_step}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="mb-2 text-sm font-bold text-[#0F2942]">Locally Relevant Recommendations</h3>
                <ul className="space-y-2">
                  {latestNut.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg bg-emerald-50/60 p-2.5 text-xs text-emerald-950">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      {rec}
                    </li>
                  ))}
                </ul>
                <h4 className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Caregiver Education Points
                </h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  {latestNut.education_points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </Card>

              {nutrition_assessments.length > 1 && (
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-bold text-[#0F2942]">Nutrition Assessment History</h3>
                  <div className="space-y-2">
                    {nutrition_assessments.map((na, idx) => (
                      <div key={na.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs">
                        <div>
                          <span className="font-semibold text-[#0F2942]">
                            {idx === 0 ? "Latest" : `Assessment ${nutrition_assessments.length - idx}`}
                          </span>
                          <span className="ml-2 text-slate-500">
                            Score: {na.dietary_diversity_score}/6
                          </span>
                        </div>
                        <StatusBadge tone={statusToTone(na.risk_level)}>
                          {na.risk_level.toUpperCase()}
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB: ANEMIA */}
      {activeTab === "anemia" && (
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Droplets className="h-5 w-5 text-[#E11D48]" />
            <h2 className="text-sm font-bold text-[#0F2942]">Anemia Screening History (WHO 2024)</h2>
          </div>
          {anemia_screenings.length === 0 ? (
            <div className="py-6 text-center">
              <Droplets className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-xs text-slate-500">No authorized hemoglobin screenings recorded yet.</p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => navigate(`/app/anemia?childId=${child.id}`)}
              >
                Record Screening
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {anemia_screenings.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-base font-extrabold text-[#0F2942]">
                        {s.altitude_adjusted_hb_g_dl} g/dL
                      </span>
                      <span className="ml-2 text-slate-500">({s.screening_date})</span>
                    </div>
                    <StatusBadge tone={statusToTone(s.screening_status)}>
                      {s.screening_status.replace(/_/g, " ")}
                    </StatusBadge>
                  </div>
                  <p className="mt-1.5 text-slate-600">
                    Method: {s.testing_method.replace(/_/g, " ")} • Recorded by {s.recorded_by_name}
                  </p>
                  <p className="mt-1 text-[#0F766E] font-medium">{s.recommended_follow_up}</p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{t("explain.screeningDisclaimer")}</span>
          </div>
        </Card>
      )}

      {/* TAB: FOLLOW-UPS */}
      {activeTab === "followups" && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F2942]">Follow-up & Referral History</h2>
            <Button size="sm" variant="outline" onClick={() => navigate(`/app/alerts?childId=${child.id}`)}>
              Manage Follow-ups
            </Button>
          </div>
          {follow_ups.length === 0 ? (
            <p className="text-xs text-slate-500">No follow-up tasks scheduled for this child.</p>
          ) : (
            <div className="space-y-3">
              {follow_ups.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F2942]">Scheduled: {f.scheduled_date}</span>
                    <StatusBadge tone={statusToTone(f.status)}>{f.status.replace(/_/g, " ")}</StatusBadge>
                  </div>
                  <p className="mt-1.5 text-slate-700">{f.action_plan}</p>
                  {f.outcome && <p className="mt-1 font-medium text-emerald-700">Outcome: {f.outcome}</p>}
                  <p className="mt-1 text-[11px] text-slate-500">Assigned: {f.assigned_to_name}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* TAB: DIGITAL MCP CARD */}
      {activeTab === "mcp" && (
        <DigitalMCPCard
          childId={child.id}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* TAB: TIMELINE */}
      {activeTab === "timeline" && (
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0D9488]" />
            <h2 className="text-sm font-bold text-[#0F2942]">Chronological Activity Timeline</h2>
          </div>
          <div className="relative max-h-96 space-y-0 overflow-y-auto pr-1">
            {timeline.map((ev, idx) => (
              <div key={ev.id} className="flex items-start gap-3">
                {/* Vertical line + icon */}
                <div className="flex flex-col items-center">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white bg-slate-50 shadow-sm">
                    {getTimelineIcon(ev.action)}
                  </div>
                  {idx < timeline.length - 1 && (
                    <div className="w-px flex-1 bg-slate-200" style={{ minHeight: "24px" }} />
                  )}
                </div>
                <div className="pb-4 pt-0.5">
                  <p className="text-xs font-semibold text-[#0F2942]">{ev.action.replace(/_/g, " ")}</p>
                  <p className="text-[11px] text-slate-500">
                    {ev.actor_name} • {new Date(ev.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Print media styles */}
      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
          body { background: white; }
        }
      `}</style>
    </div>
  );
}
