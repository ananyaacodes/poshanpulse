import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  BookHeart,
  Calendar,
  Download,
  Droplets,
  FileSpreadsheet,
  ShieldAlert,
  User,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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

export function ChildProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { addToast } = useToast();

  const [profile, setProfile] = useState<ChildProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);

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

  const { child, measurements, nutrition_assessments, anemia_screenings, follow_ups, timeline } = profile;
  const latestMeas = measurements[measurements.length - 1];
  const latestNut = nutrition_assessments[0];
  const latestHb = anemia_screenings[0];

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

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate("/app/children")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2942]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Children Directory
        </button>

        <div className="flex flex-wrap gap-2">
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
      <Card className="p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-[#0D9488]">
              <User className="h-7 w-7" />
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
                DOB: {child.date_of_birth} ({child.age_months} months) • {child.gender.toUpperCase()} • {child.centre_name} ({child.village}, {child.district})
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Guardian: <strong>{child.guardian_name}</strong> ({child.guardian_relationship}) • {child.guardian_phone} • Diet:{" "}
                {child.dietary_preference.replace("_", " ")} • Allergies: {child.food_allergies}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[10px] text-slate-500">Latest Growth</div>
              <div className="mt-0.5 font-bold text-[#0F2942]">
                {latestMeas ? `${latestMeas.height_cm}cm / ${latestMeas.weight_kg}kg` : "Pending"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[10px] text-slate-500">Nutrition Risk</div>
              <div className="mt-0.5 font-bold uppercase text-[#0F2942]">
                {latestNut ? latestNut.risk_level : "Pending"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[10px] text-slate-500">Hemoglobin</div>
              <div className="mt-0.5 font-bold text-[#0F2942]">
                {latestHb ? `${latestHb.altitude_adjusted_hb_g_dl} g/dL` : "Not screened"}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Growth History & Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-6">
          <h2 className="text-sm font-bold text-[#0F2942]">Growth Trajectory (Height &amp; Weight)</h2>
          <p className="mb-3 text-xs text-slate-500">Longitudinal anthropometric measurements across visits</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={measurements}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="measurement_date" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="weight_kg" name="Weight (kg)" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line yAxisId="right" type="monotone" dataKey="height_cm" name="Height (cm)" stroke="#0284C7" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-6">
          <h2 className="text-sm font-bold text-[#0F2942]">WHO Growth Indicators History</h2>
          <p className="mb-3 text-xs text-slate-500">
            {latestMeas?.assessment?.reference_standard || "WHO Child Growth Standards / Growth Reference"}
          </p>
          <div className="max-h-60 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-2.5 py-2">Date</th>
                  <th className="px-2.5 py-2">Ht / Wt</th>
                  <th className="px-2.5 py-2">WAZ</th>
                  <th className="px-2.5 py-2">HAZ</th>
                  <th className="px-2.5 py-2">WHZ/BAZ</th>
                  <th className="px-2.5 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {measurements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-2.5 py-2 tabular-nums">{m.measurement_date}</td>
                    <td className="px-2.5 py-2 tabular-nums">{m.height_cm}cm / {m.weight_kg}kg</td>
                    <td className="px-2.5 py-2 tabular-nums">{m.assessment?.waz ?? "N/A"}</td>
                    <td className="px-2.5 py-2 tabular-nums">{m.assessment?.haz ?? "N/A"}</td>
                    <td className="px-2.5 py-2 tabular-nums">
                      {m.assessment?.whz ?? m.assessment?.baz ?? "N/A"}
                    </td>
                    <td className="px-2.5 py-2">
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

      {/* Nutrition History + Anemia Screening */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F2942]">Explainable Nutrition History</h2>
            {latestNut && (
              <StatusBadge tone={statusToTone(latestNut.risk_level)}>
                Risk: {latestNut.risk_level.toUpperCase()}
              </StatusBadge>
            )}
          </div>
          {!latestNut ? (
            <p className="text-xs text-slate-500">No nutrition intelligence assessment logged yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-bold text-[#0F2942]">{t("explain.whyFlagged")}</p>
                {latestNut.explanation_items.map((item) => (
                  <div key={item.rule_id} className="mt-2 border-l-2 border-[#0D9488] pl-2.5">
                    <div className="font-semibold text-[#0F2942]">{item.indicator}</div>
                    <div className="text-slate-600">{item.reason}</div>
                    <div className="text-[11px] text-slate-500">Input: {item.input_used} • {item.reference}</div>
                  </div>
                ))}
              </div>
              <div>
                <p className="font-bold text-[#0F2942]">Recommended Food &amp; Care Steps:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                  {latestNut.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#E11D48]" />
            <h2 className="text-sm font-bold text-[#0F2942]">Anemia Screening History (WHO 2024)</h2>
          </div>
          {anemia_screenings.length === 0 ? (
            <p className="text-xs text-slate-500">No authorized hemoglobin screenings recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {anemia_screenings.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F2942]">
                      {s.altitude_adjusted_hb_g_dl} g/dL ({s.screening_date})
                    </span>
                    <StatusBadge tone={statusToTone(s.screening_status)}>
                      {s.screening_status.replace(/_/g, " ")}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Method: {s.testing_method.replace(/_/g, " ")} • Verified by {s.recorded_by_name}
                  </p>
                  <p className="mt-1 text-slate-600">{s.recommended_follow_up}</p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{t("explain.screeningDisclaimer")}</span>
          </div>
        </Card>
      </div>

      {/* Follow-ups & Activity Timeline */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F2942]">Follow-up &amp; Referral History</h2>
            <Button size="sm" variant="outline" onClick={() => navigate(`/app/alerts?childId=${child.id}`)}>
              Manage Follow-ups
            </Button>
          </div>
          {follow_ups.length === 0 ? (
            <p className="text-xs text-slate-500">No follow-up tasks scheduled for this child.</p>
          ) : (
            <div className="space-y-2.5">
              {follow_ups.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F2942]">Scheduled: {f.scheduled_date}</span>
                    <StatusBadge tone={statusToTone(f.status)}>{f.status.replace(/_/g, " ")}</StatusBadge>
                  </div>
                  <p className="mt-1 text-slate-700">{f.action_plan}</p>
                  {f.outcome && <p className="mt-1 font-medium text-emerald-700">Outcome: {f.outcome}</p>}
                  <p className="mt-1 text-[11px] text-slate-500">Assigned: {f.assigned_to_name}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#0D9488]" />
            <h2 className="text-sm font-bold text-[#0F2942]">Chronological Activity Timeline</h2>
          </div>
          <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {timeline.map((ev) => (
              <div key={ev.id} className="flex items-start gap-3 border-l-2 border-slate-200 pl-3 text-xs">
                <div>
                  <p className="font-semibold text-[#0F2942]">{ev.action.replace(/_/g, " ")}</p>
                  <p className="text-[11px] text-slate-500">
                    {ev.actor_name} • {new Date(ev.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
