import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Coins,
  Info,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Button, Card, Skeleton, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";

interface LocalFoodRecommendation {
  key: string;
  name: string;
  category: string;
  benefits: string[];
  reason: string;
  affordability: string;
  est_cost_inr: string;
  alternatives: string[];
}

interface DailyMealSlot {
  slot: string;
  items: string;
  portion: string;
  benefits: string;
  affordability: string;
  alternatives: string[];
}

interface WeeklyMealRow {
  day: string;
  breakfast: string;
  lunch: string;
  snack: string;
  dinner: string;
  est_daily_cost: string;
}

export interface LocalNutritionResponse {
  child_profile: {
    child_id: number;
    child_uid: string;
    full_name: string;
    age_months: number;
    gender: string;
    height_cm: number | null;
    weight_kg: number | null;
    dietary_preference: string;
    food_allergies: string;
  };
  status_overview: {
    waz: number | null;
    haz: number | null;
    whz: number | null;
    baz: number | null;
    nutrition_risk: string;
    anemia_status: string;
    hb_g_dl: number | null;
  };
  language: string;
  focus_areas: Array<{ key: string; title: string; guidance: string }>;
  safety_notices: string[];
  food_recommendations: LocalFoodRecommendation[];
  daily_meal_plan: DailyMealSlot[];
  weekly_meal_plan: WeeklyMealRow[];
  medical_disclaimer: string;
}

interface LocalNutritionEngineCardProps {
  childId: number;
  refreshKey?: number;
}

export function LocalNutritionEngineCard({ childId, refreshKey }: LocalNutritionEngineCardProps) {
  const { lang, t } = useI18n();
  const { addToast } = useToast();

  const [data, setData] = useState<LocalNutritionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [seedOffset, setSeedOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<"daily" | "weekly" | "foods">("daily");

  const loadRecommendations = useCallback(
    async (cid: number, language: string, offset: number) => {
      if (!cid) return;
      setLoading(true);
      setError("");
      try {
        const res = await apiRequest<LocalNutritionResponse>(
          `/nutrition/children/${cid}/recommendations?lang=${language}&seed_offset=${offset}`
        );
        setData(res);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not load local nutrition recommendations.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setSeedOffset(0);
  }, [childId]);

  useEffect(() => {
    if (childId) {
      loadRecommendations(childId, lang, seedOffset);
    }
  }, [childId, lang, seedOffset, refreshKey, loadRecommendations]);

  const handleRegenerate = () => {
    const next = seedOffset + 1;
    setSeedOffset(next);
    addToast("Plan Updated", "Generated a fresh Odisha-local meal rotation for this child.", "info");
  };

  if (!childId) {
    return (
      <Card className="p-6 text-center text-xs text-slate-500">
        {t("localNut.empty")}
      </Card>
    );
  }

  if (loading && !data) {
    return (
      <Card className="p-6">
        <p className="mb-3 text-xs font-medium text-[#0D9488]">{t("localNut.loading")}</p>
        <Skeleton className="h-64" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-rose-200 bg-rose-50/70 p-5 text-xs text-rose-900">
        <p className="font-bold">Could not generate local nutrition recommendations</p>
        <p className="mt-1">{error}</p>
        <Button size="sm" className="mt-3" onClick={() => loadRecommendations(childId, lang, seedOffset)}>
          Retry
        </Button>
      </Card>
    );
  }

  if (!data) return null;

  const { child_profile: cp, status_overview: st } = data;

  return (
    <Card className="overflow-hidden border border-teal-200/80">
      {/* Header */}
      <div className="border-b border-slate-100 bg-gradient-to-r from-[#0F2942] to-[#0D9488] px-5 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Sparkles className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t("localNut.title")}</h2>
              <p className="text-xs text-teal-100">{t("localNut.subtitle")}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRegenerate}
            disabled={loading}
            className="bg-white text-[#0F2942] hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {t("localNut.regenerate")}
          </Button>
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Child Profile Summary & Nutritional Status Overview */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F2942]">
              {t("localNut.profileOverview")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge tone="teal">{cp.dietary_preference.replace(/_/g, " ")}</StatusBadge>
              <StatusBadge tone={statusToTone(st.nutrition_risk)}>Nutrition: {st.nutrition_risk}</StatusBadge>
              <StatusBadge tone={statusToTone(st.anemia_status)}>
                Anemia: {st.anemia_status.replace(/_/g, " ")}
              </StatusBadge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-500">Child:</span>{" "}
              <b className="text-[#0F2942]">
                {cp.full_name} ({cp.child_uid})
              </b>
            </div>
            <div>
              <span className="text-slate-500">Age / Sex:</span>{" "}
              <b className="text-[#0F2942]">
                {cp.age_months}m • {cp.gender.toUpperCase()}
              </b>
            </div>
            <div>
              <span className="text-slate-500">Wt / Ht:</span>{" "}
              <b className="text-[#0F2942]">
                {cp.weight_kg ?? "—"} kg / {cp.height_cm ?? "—"} cm
              </b>
            </div>
            <div>
              <span className="text-slate-500">WAZ / HAZ / Hb:</span>{" "}
              <b className="text-[#0F2942]">
                {st.waz ?? "—"} / {st.haz ?? "—"} / {st.hb_g_dl ? `${st.hb_g_dl} g/dL` : "—"}
              </b>
            </div>
          </div>
        </div>

        {/* Safety Notices (Infant, Choking, Allergies) */}
        {data.safety_notices.length > 0 && (
          <div className="space-y-2">
            {data.safety_notices.map((notice, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{notice}</span>
              </div>
            ))}
          </div>
        )}

        {/* Focus Areas */}
        <div className="grid gap-3 md:grid-cols-3">
          {data.focus_areas.map((fa) => (
            <div
              key={fa.key}
              className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3 text-xs"
            >
              <div className="flex items-center gap-1.5 font-bold text-[#0F2942]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
                {fa.title}
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-700">{fa.guidance}</p>
            </div>
          ))}
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("daily")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "daily" ? "bg-[#0F2942] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            {t("localNut.tabDaily")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("weekly")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "weekly" ? "bg-[#0F2942] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {t("localNut.tabWeekly")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("foods")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "foods" ? "bg-[#0F2942] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Leaf className="h-3.5 w-3.5" />
            {t("localNut.tabFoods")} ({data.food_recommendations.length})
          </button>
        </div>

        {/* Tab 1: Daily Meal Plan */}
        {activeTab === "daily" && (
          <div className="grid gap-3 md:grid-cols-2">
            {data.daily_meal_plan.map((m) => (
              <div key={m.slot} className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#0D9488]/10 px-2 py-0.5 text-[11px] font-bold uppercase text-[#0D9488]">
                    {m.slot}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <Coins className="h-3.5 w-3.5" /> {m.affordability}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-[#0F2942]">{m.items}</p>
                <p className="mt-1 text-slate-600">
                  <b>{t("localNut.portion")}:</b> {m.portion}
                </p>
                <p className="mt-1 text-slate-600">
                  <b>{t("localNut.benefits")}:</b> {m.benefits}
                </p>
                {m.alternatives.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    <b>{t("localNut.alternatives")}:</b> {m.alternatives.join(" • ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Weekly Meal Planner */}
        {activeTab === "weekly" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Day</th>
                  <th className="px-3 py-2.5">Breakfast</th>
                  <th className="px-3 py-2.5">Lunch</th>
                  <th className="px-3 py-2.5">Snack</th>
                  <th className="px-3 py-2.5">Dinner</th>
                  <th className="px-3 py-2.5">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.weekly_meal_plan.map((row) => (
                  <tr key={row.day} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-bold text-[#0F2942]">{row.day}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.breakfast}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.lunch}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.snack}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.dinner}</td>
                    <td className="px-3 py-2.5 font-semibold text-emerald-700">{row.est_daily_cost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Odisha Local Foods with Explanations */}
        {activeTab === "foods" && (
          <div className="grid gap-3 md:grid-cols-2">
            {data.food_recommendations.map((food) => (
              <div key={food.key} className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2942]">{food.name}</h3>
                    <span className="text-[11px] font-medium text-slate-500">{food.affordability}</span>
                  </div>
                  <StatusBadge tone="mint">{food.est_cost_inr}</StatusBadge>
                </div>

                <div className="mt-2.5">
                  <p className="font-semibold text-[#0F2942]">{t("localNut.benefits")}:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                    {food.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-2.5 rounded-lg bg-teal-50/60 p-2.5 text-slate-800">
                  <span className="font-semibold text-[#0D9488]">{t("localNut.reason")}: </span>
                  {food.reason}
                </div>

                {food.alternatives.length > 0 && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    <b>{t("localNut.alternatives")}:</b> {food.alternatives.join(" • ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Medical Safety Disclaimer */}
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
          <span>{data.medical_disclaimer}</span>
        </div>
      </div>
    </Card>
  );
}
