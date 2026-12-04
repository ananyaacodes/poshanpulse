import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Activity, AlertTriangle, CheckCircle2, Info, Scale } from "lucide-react";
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
import { VoiceInputButton } from "@/components/VoiceInputButton";
import { Button, Card, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { getCachedChildren } from "@/services/offlineDb";
import { ChildSummary, GrowthAssessment, GrowthMeasurement } from "@/types";

const measurementSchema = z.object({
  child_id: z.coerce.number().min(1, "Select a child"),
  measurement_date: z.string().min(8, "Date is required"),
  height_cm: z.coerce.number().min(35, "Min 35 cm").max(200, "Max 200 cm"),
  weight_kg: z.coerce.number().min(1.2, "Min 1.2 kg").max(120, "Max 120 kg"),
  measurement_method: z.enum(["recumbent_length", "standing_height"]),
  measurement_context: z.enum(["routine_monthly", "follow_up", "campaign", "initial_intake"]),
});

type MeasurementFormValues = z.infer<typeof measurementSchema>;

interface ReferencePoint {
  age_months: number;
  sd_neg2: number;
  median: number;
  sd_pos2: number;
}

interface GrowthAnalysisResponse {
  child_id: number;
  child_uid: string;
  full_name: string;
  gender: string;
  measurements: GrowthMeasurement[];
  latest_assessment: GrowthAssessment | null;
  velocity: { weight_change_kg: number; height_change_cm: number; months_between: number } | null;
  weight_reference_curve: ReferencePoint[];
  height_reference_curve: ReferencePoint[];
}

export function GrowthMonitoringPage() {
  const [searchParams] = useSearchParams();
  const { t } = useI18n();
  const { isOnline, queueMutation } = useSync();
  const { addToast } = useToast();

  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number>(Number(searchParams.get("childId")) || 0);
  const [periodMonths, setPeriodMonths] = useState<string>("all");
  const [analysis, setAnalysis] = useState<GrowthAnalysisResponse | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MeasurementFormValues>({
    resolver: zodResolver(measurementSchema),
    defaultValues: {
      measurement_date: new Date().toISOString().slice(0, 10),
      measurement_method: "standing_height",
      measurement_context: "routine_monthly",
    },
  });

  useEffect(() => {
    const loadChildren = async () => {
      try {
        if (isOnline) {
          const res = await apiRequest<{ items: ChildSummary[] }>("/children?page=1&page_size=100");
          setChildren(res.items);
          if (res.items.length > 0) {
            const initial = Number(searchParams.get("childId")) || res.items[0].id;
            setSelectedChildId(initial);
            setValue("child_id", initial);
          }
        } else {
          const cached = await getCachedChildren();
          setChildren(cached);
          if (cached.length > 0) {
            setSelectedChildId(cached[0].id);
            setValue("child_id", cached[0].id);
          }
        }
      } catch {
        const cached = await getCachedChildren();
        setChildren(cached);
      }
    };
    loadChildren();
  }, [isOnline, searchParams, setValue]);

  const loadAnalysis = async (cid: number, period: string) => {
    if (!cid || !isOnline) return;
    setLoadingAnalysis(true);
    try {
      const q = period !== "all" ? `?period_months=${period}` : "";
      const res = await apiRequest<GrowthAnalysisResponse>(`/growth/children/${cid}/analysis${q}`);
      setAnalysis(res);
    } catch (err) {
      addToast("Growth Load Failed", err instanceof Error ? err.message : "Error loading analysis.", "error");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      setValue("child_id", selectedChildId);
      const childObj = children.find((c) => c.id === selectedChildId);
      if (childObj) {
        setValue("measurement_method", childObj.age_months < 24 ? "recumbent_length" : "standing_height");
      }
      loadAnalysis(selectedChildId, periodMonths);
    }
  }, [selectedChildId, periodMonths, isOnline]);

  // Parse voice numbers like "height 86.5 weight 11.2"
  const handleVoiceParse = (text: string) => {
    const hMatch = text.match(/(?:height|length|ht)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const wMatch = text.match(/(?:weight|wt)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (hMatch) setValue("height_cm", Number(hMatch[1]), { shouldValidate: true });
    if (wMatch) setValue("weight_kg", Number(wMatch[1]), { shouldValidate: true });
    if (!hMatch && !wMatch) {
      const nums = text.match(/\d+(?:\.\d+)?/g);
      if (nums && nums.length >= 2) {
        setValue("height_cm", Number(nums[0]), { shouldValidate: true });
        setValue("weight_kg", Number(nums[1]), { shouldValidate: true });
      }
    }
    addToast("Voice Transcript Applied", "Please verify height and weight values before saving.", "info");
  };

  const minAllowedHeight = useMemo(() => {
    const heights: number[] = [];
    if (analysis?.measurements?.length) {
      for (const m of analysis.measurements) {
        heights.push(m.height_cm);
      }
    }
    const selectedChild = children.find((c) => c.id === selectedChildId);
    if (selectedChild?.latest_height_cm) {
      heights.push(selectedChild.latest_height_cm);
    }
    return heights.length > 0 ? Math.max(...heights) : null;
  }, [analysis, children, selectedChildId]);

  const onSubmit = async (values: MeasurementFormValues) => {
    if (minAllowedHeight !== null && values.height_cm < minAllowedHeight) {
      const msg = `Current height (${values.height_cm} cm) must be >= previous recorded height (${minAllowedHeight} cm); height cannot decrease.`;
      setError("height_cm", { type: "manual", message: msg });
      addToast("Invalid Height", msg, "error");
      return;
    }

    if (!isOnline) {
      await queueMutation(
        "growth_measurement",
        `Growth Entry for Child #${values.child_id} (${values.height_cm}cm, ${values.weight_kg}kg)`,
        values
      );
      addToast("Saved Offline", t("err.offlineSaved"), "warning");
      return;
    }

    try {
      const res = await apiRequest<{ assessment: GrowthAssessment }>("/growth/measurements", {
        method: "POST",
        body: JSON.stringify(values),
      });
      addToast(
        "Growth Assessment Computed",
        `WHO Status: ${res.assessment.overall_status.replace(/_/g, " ")}`,
        res.assessment.overall_status === "normal" ? "success" : "warning"
      );
      loadAnalysis(values.child_id, periodMonths);
    } catch (err) {
      addToast("Submission Error", err instanceof Error ? err.message : "Failed to save measurement.", "error");
    }
  };

  // Merge WHO reference curves with child's actual measurements by age_months for overlay charting
  const weightOverlay = useMemo(() => {
    if (!analysis) return [];
    const map = new Map<number, Record<string, number>>();
    for (const p of analysis.weight_reference_curve) {
      map.set(p.age_months, { age_months: p.age_months, sd_neg2: p.sd_neg2, median: p.median, sd_pos2: p.sd_pos2 });
    }
    for (const m of analysis.measurements) {
      const rounded = Math.round(m.age_months);
      const existing = map.get(rounded) || { age_months: rounded };
      map.set(rounded, { ...existing, child_weight: m.weight_kg });
    }
    return Array.from(map.values()).sort((a, b) => a.age_months - b.age_months);
  }, [analysis]);

  const heightOverlay = useMemo(() => {
    if (!analysis) return [];
    const map = new Map<number, Record<string, number>>();
    for (const p of analysis.height_reference_curve) {
      map.set(p.age_months, { age_months: p.age_months, sd_neg2: p.sd_neg2, median: p.median, sd_pos2: p.sd_pos2 });
    }
    for (const m of analysis.measurements) {
      const rounded = Math.round(m.age_months);
      const existing = map.get(rounded) || { age_months: rounded };
      map.set(rounded, { ...existing, child_height: m.height_cm });
    }
    return Array.from(map.values()).sort((a, b) => a.age_months - b.age_months);
  }, [analysis]);

  const latest = analysis?.latest_assessment;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.growth")}</h1>
          <p className="text-sm text-slate-600">
            WHO Child Growth Standards (0–5 yrs) &amp; WHO Growth Reference (5–19 yrs) via validated LMS tables.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedChildId}
            onChange={(e) => setSelectedChildId(Number(e.target.value))}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium"
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.child_uid} — {c.full_name} ({c.age_months}m)
              </option>
            ))}
          </select>
          <select
            value={periodMonths}
            onChange={(e) => setPeriodMonths(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs"
          >
            <option value="all">All Time</option>
            <option value="3">Last 3 Months</option>
            <option value="6">Last 6 Months</option>
            <option value="12">Last 12 Months</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Measurement Entry Form */}
        <Card className="p-5 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#0D9488]" />
            <h2 className="text-base font-bold text-[#0F2942]">{t("btn.recordGrowth")}</h2>
          </div>

          <VoiceInputButton
            hint="Say e.g. 'Height 88 weight 11.5' then review before submitting."
            onApplyTranscript={handleVoiceParse}
          />

          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold">Child *</label>
              <select
                {...register("child_id")}
                onChange={(e) => setSelectedChildId(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.child_uid} — {c.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Measurement Date *</label>
              <input
                type="date"
                {...register("measurement_date")}
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Height / Length (cm) *</label>
                <input
                  type="number"
                  step="0.1"
                  min={minAllowedHeight ?? 35}
                  {...register("height_cm")}
                  placeholder={minAllowedHeight ? `>= ${minAllowedHeight} cm` : "e.g. 88.5"}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
                {minAllowedHeight !== null && !errors.height_cm && (
                  <p className="mt-1 text-[10px] text-slate-500">
                    Must be &ge; {minAllowedHeight} cm (cannot decrease)
                  </p>
                )}
                {errors.height_cm && <p className="mt-1 text-[11px] text-rose-600">{errors.height_cm.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Weight (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  {...register("weight_kg")}
                  placeholder="e.g. 11.4"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
                {errors.weight_kg && <p className="mt-1 text-[11px] text-rose-600">{errors.weight_kg.message}</p>}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Measurement Method *</label>
              <select {...register("measurement_method")} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
                <option value="recumbent_length">Recumbent Length (Lying down, &lt; 2 yrs)</option>
                <option value="standing_height">Standing Height (&gt;= 2 yrs)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Measurement Context</label>
              <select {...register("measurement_context")} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
                <option value="routine_monthly">Routine Monthly Monitoring</option>
                <option value="follow_up">Follow-up Re-measurement</option>
                <option value="campaign">Poshan Abhiyaan / RBSK Campaign</option>
                <option value="initial_intake">Initial Intake</option>
              </select>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <Activity className="h-4 w-4" />
              {isSubmitting ? "Computing WHO Z-Scores..." : "Save & Analyze Growth"}
            </Button>
          </form>
        </Card>

        {/* Latest WHO Z-Score Assessment & Alert Card */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0F2942]">
                  {analysis ? `${analysis.full_name} (${analysis.child_uid})` : "WHO Growth Assessment"}
                </h2>
                <p className="text-xs text-slate-500">
                  {latest?.reference_standard || "Select a child to inspect validated WHO Z-scores"}
                </p>
              </div>
              {latest && (
                <StatusBadge tone={statusToTone(latest.overall_status)}>
                  {latest.overall_status === "normal" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {latest.overall_status.replace(/_/g, " ").toUpperCase()}
                </StatusBadge>
              )}
            </div>

            {loadingAnalysis ? (
              <p className="py-6 text-xs text-slate-500">Calculating &amp; loading WHO reference curves...</p>
            ) : !latest ? (
              <p className="py-6 text-xs text-slate-500">No measurements recorded yet for this child.</p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { code: "WAZ", label: "Weight-for-Age", val: latest.waz, status: latest.waz_status },
                    { code: "HAZ", label: "Height-for-Age", val: latest.haz, status: latest.haz_status },
                    { code: "WHZ", label: "Weight-for-Height", val: latest.whz, status: latest.whz_status },
                    { code: "BAZ", label: "BMI-for-Age", val: latest.baz, status: latest.baz_status },
                  ].map((z) => (
                    <div key={z.code} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      <div className="text-[11px] font-bold text-slate-500">
                        {z.code} • {z.label}
                      </div>
                      <div className="mt-1 text-xl font-extrabold tabular-nums text-[#0F2942]">
                        {z.val !== null ? `${z.val > 0 ? "+" : ""}${z.val}` : "N/A"}
                      </div>
                      <div className="mt-1 text-[10px] font-medium text-slate-600">
                        {z.status.replace(/_/g, " ")}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Growth Alert / Explanation */}
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    latest.overall_status === "normal"
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                      : "border-rose-200 bg-rose-50/70 text-rose-950"
                  }`}
                >
                  <p className="font-bold">Indicator Interpretation:</p>
                  <p className="mt-1">{latest.explanation}</p>
                  <p className="mt-1.5 font-semibold">Recommended Next Step: {latest.recommended_action}</p>
                  <p className="mt-1.5 text-[11px] opacity-80">{latest.calculation_notes}</p>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                  <span>{latest.disclaimer}</span>
                </div>
              </div>
            )}
          </Card>

          {/* Reference Standard Overlay Charts */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-4">
              <h3 className="text-xs font-bold text-[#0F2942]">Weight vs WHO Reference Bands (kg)</h3>
              <p className="mb-2 text-[11px] text-slate-500">Child trajectory overlaid on WHO -2 SD / Median / +2 SD</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightOverlay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="age_months" tick={{ fontSize: 10 }} unit="m" />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="sd_pos2" name="+2 SD" stroke="#CBD5E1" strokeDasharray="4 4" dot={false} />
                    <Line type="monotone" dataKey="median" name="WHO Median" stroke="#0284C7" strokeDasharray="3 3" dot={false} />
                    <Line type="monotone" dataKey="sd_neg2" name="-2 SD" stroke="#F59E0B" strokeDasharray="4 4" dot={false} />
                    <Line type="monotone" dataKey="child_weight" name="Child Weight" stroke="#0D9488" strokeWidth={2.5} connectNulls dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-4">
              <h3 className="text-xs font-bold text-[#0F2942]">Height/Length vs WHO Reference Bands (cm)</h3>
              <p className="mb-2 text-[11px] text-slate-500">Child stature overlaid on WHO -2 SD / Median / +2 SD</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={heightOverlay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="age_months" tick={{ fontSize: 10 }} unit="m" />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="sd_pos2" name="+2 SD" stroke="#CBD5E1" strokeDasharray="4 4" dot={false} />
                    <Line type="monotone" dataKey="median" name="WHO Median" stroke="#0284C7" strokeDasharray="3 3" dot={false} />
                    <Line type="monotone" dataKey="sd_neg2" name="-2 SD" stroke="#F59E0B" strokeDasharray="4 4" dot={false} />
                    <Line type="monotone" dataKey="child_height" name="Child Height" stroke="#0F2942" strokeWidth={2.5} connectNulls dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
