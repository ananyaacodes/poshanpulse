import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookHeart, CheckCircle2, HelpCircle, Info, ShieldCheck, Sparkles } from "lucide-react";
import { LocalNutritionEngineCard } from "@/components/LocalNutritionEngineCard";
import { Button, Card, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { ChildSummary, NutritionAssessment } from "@/types";

export function NutritionIntelligencePage() {
  const [searchParams] = useSearchParams();
  const { t } = useI18n();
  const { addToast } = useToast();

  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number>(Number(searchParams.get("childId")) || 0);
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [pulses, setPulses] = useState(true);
  const [greens, setGreens] = useState(true);
  const [milkCurd, setMilkCurd] = useState(true);
  const [fruits, setFruits] = useState(true);
  const [eggs, setEggs] = useState(false);
  const [millets, setMillets] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [activeAssessment, setActiveAssessment] = useState<NutritionAssessment | null>(null);

  useEffect(() => {
    apiRequest<{ items: ChildSummary[] }>("/children?page=1&page_size=100")
      .then((res) => {
        setChildren(res.items);
        if (res.items.length > 0) {
          const init = Number(searchParams.get("childId")) || res.items[0].id;
          setSelectedChildId(init);
        }
      })
      .catch(() => undefined);
  }, [searchParams]);

  useEffect(() => {
    if (!selectedChildId) return;
    apiRequest<{ assessments: NutritionAssessment[] }>(`/nutrition/children/${selectedChildId}`)
      .then((res) => {
        setActiveAssessment(res.assessments[0] || null);
      })
      .catch(() => undefined);
  }, [selectedChildId]);

  const selectedChild = children.find((c) => c.id === selectedChildId);

  const handleRunAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChildId) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<NutritionAssessment>("/nutrition/assessments", {
        method: "POST",
        body: JSON.stringify({
          child_id: selectedChildId,
          meals_per_day: mealsPerDay,
          consumes_pulses: pulses,
          consumes_greens: greens,
          consumes_milk_curd: milkCurd,
          consumes_fruits: fruits,
          consumes_eggs: eggs,
          consumes_millets: millets,
          dietary_notes: notes,
        }),
      });
      setActiveAssessment(res);
      addToast(
        "Nutrition Intelligence Complete",
        `Risk Level: ${res.risk_level.toUpperCase()} (${res.dietary_diversity_score}/6 food groups)`,
        res.risk_level === "low" ? "success" : "warning"
      );
    } catch (err) {
      addToast("Assessment Failed", err instanceof Error ? err.message : "Could not run assessment.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.nutrition")}</h1>
            <StatusBadge tone="sky">Explainable Rules Engine</StatusBadge>
          </div>
          <p className="text-sm text-slate-600">
            Transparent rule-based nutrition intelligence combining WHO growth Z-scores, hemoglobin, and Indian dietary diversity.
          </p>
        </div>
      </div>

      {/* Transparency Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
        <div>
          <strong>Transparency Disclosure:</strong> POSHANPULSE uses deterministic clinical &amp; ICMR-NIN / WHO IYCF dietary rules â€” not a black-box ML model trained on synthetic data. Every flag displays exact input triggers, reference standards, and zero medication or supplement prescriptions.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Assessment Input Form */}
        <Card className="p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <BookHeart className="h-5 w-5 text-[#0D9488]" />
            <h2 className="text-base font-bold text-[#0F2942]">Collect Dietary &amp; Context Inputs</h2>
          </div>

          <form onSubmit={handleRunAssessment} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Select Child *</label>
              <select
                value={selectedChildId}
                onChange={(e) => setSelectedChildId(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.child_uid} â€” {c.full_name} ({c.age_months}m, {c.dietary_preference})
                  </option>
                ))}
              </select>
              {selectedChild && (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Latest Growth: <strong>{selectedChild.latest_growth_status.replace(/_/g, " ")}</strong> â€¢ Allergies:{" "}
                  <strong>{selectedChild.food_allergies}</strong>
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Meals &amp; Nutritious Snacks Per Day</label>
              <input
                type="number"
                min={1}
                max={8}
                value={mealsPerDay}
                onChange={(e) => setMealsPerDay(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold">Regularly Consumed Indian Food Groups (check all):</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: "Dal & Pulses", checked: pulses, set: setPulses },
                  { label: "Green Leafy Veg", checked: greens, set: setGreens },
                  { label: "Milk & Curd", checked: milkCurd, set: setMilkCurd },
                  { label: "Seasonal Fruits", checked: fruits, set: setFruits },
                  { label: "Eggs (if acceptable)", checked: eggs, set: setEggs },
                  { label: "Millets (Ragi/Jowar)", checked: millets, set: setMillets },
                ].map((fg) => (
                  <label
                    key={fg.label}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${
                      fg.checked ? "border-[#0D9488] bg-teal-50/50 font-semibold text-[#0F2942]" : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={fg.checked}
                      onChange={(e) => fg.set(e.target.checked)}
                      className="h-4 w-4 accent-[#0D9488]"
                    />
                    {fg.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Caregiver / Field Observation Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Appetite, feeding barriers, Take-Home Ration utilization..."
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              <Sparkles className="h-4 w-4" />
              {submitting ? "Evaluating Rules..." : t("btn.runAssessment")}
            </Button>
          </form>
        </Card>

        {/* Explainability Panel: "Why was this child flagged?" */}
        <div className="space-y-4 lg:col-span-7">
          {!activeAssessment ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              Run or select a child with a nutrition assessment to inspect the explainability panel.
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-[#0284C7]" />
                    <h2 className="text-base font-bold text-[#0F2942]">{t("explain.whyFlagged")}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      Diversity: <strong>{activeAssessment.dietary_diversity_score}/6</strong>
                    </span>
                    <StatusBadge tone={statusToTone(activeAssessment.risk_level)}>
                      RISK: {activeAssessment.risk_level.toUpperCase()}
                    </StatusBadge>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {activeAssessment.explanation_items.map((item) => (
                    <div key={item.rule_id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#0F2942]">{item.indicator}</span>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {item.certainty}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-700">
                        <strong>Reason:</strong> {item.reason}
                      </p>
                      <p className="mt-1 text-slate-600">
                        <strong>Input Data Used:</strong> {item.input_used}
                      </p>
                      <p className="mt-1 text-slate-500">
                        <strong>Reference Standard:</strong> {item.reference}
                      </p>
                      <p className="mt-1.5 font-semibold text-[#0F766E]">
                        Suggested Next Step: {item.next_step}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-bold text-[#0F2942]">
                  Locally Relevant Indian Nutrition Recommendations
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tailored to dietary preference &amp; allergies â€” no medications or supplement dosages prescribed.
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {activeAssessment.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg bg-emerald-50/60 p-2.5 text-emerald-950">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>

                <h4 className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Age-Appropriate Caregiver Education
                </h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  {activeAssessment.education_points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>{t("explain.screeningDisclaimer")}</span>
                </div>
              </Card>
            </>
          )}

          {/* Odisha Smart Local Nutrition Recommendation Engine */}
          <LocalNutritionEngineCard
            childId={selectedChildId}
            refreshKey={activeAssessment?.id}
          />
        </div>
      </div>
    </div>
  );
}
