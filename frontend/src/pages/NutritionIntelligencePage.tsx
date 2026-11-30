import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookHeart, CheckCircle2, Egg, HelpCircle, Info, Leaf, ShieldCheck, Sparkles, UtensilsCrossed } from "lucide-react";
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
          <strong>Transparency Disclosure:</strong> POSHANPULSE uses deterministic clinical &amp; ICMR-NIN / WHO IYCF dietary rules — not a black-box ML model trained on synthetic data. Every flag displays exact input triggers, reference standards, and zero medication or supplement prescriptions.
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
                    {c.child_uid} — {c.full_name} ({c.age_months}m, {c.dietary_preference})
                  </option>
                ))}
              </select>
              {selectedChild && (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Latest Growth: <strong>{selectedChild.latest_growth_status.replace(/_/g, " ")}</strong> • Allergies:{" "}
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
                  Tailored to dietary preference &amp; allergies — no medications or supplement dosages prescribed.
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
              <SmartMealPlannerCard assessment={activeAssessment} child={selectedChild ?? null} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Smart Meal Planner — Types
// ─────────────────────────────────────────────────────────────────────────────

type FoodGroupKey = "pulses" | "greens" | "milk_curd" | "fruits" | "eggs" | "millets";

interface MealSlot {
  /** Display name of the meal slot */
  label: string;
  /** Main food item(s) */
  dish: string;
  /** Short description / preparation hint */
  note: string;
  /** Food groups covered by this slot */
  groups: FoodGroupKey[];
}

interface DayPlan {
  breakfast: MealSlot;
  mid_morning: MealSlot;
  lunch: MealSlot;
  evening: MealSlot;
  dinner: MealSlot;
}

type MealPlanMatrix = {
  /** key: dietary_preference */
  [diet in "vegetarian" | "eggetarian" | "non_vegetarian"]: [DayPlan, DayPlan, DayPlan];
};

// ─────────────────────────────────────────────────────────────────────────────
// Meal Data
// ─────────────────────────────────────────────────────────────────────────────

const MEAL_PLAN_DATA: MealPlanMatrix = {
  vegetarian: [
    // Day 1
    {
      breakfast: {
        label: "Breakfast",
        dish: "Ragi Porridge with Jaggery",
        note: "Finger millet porridge sweetened with jaggery; add a pinch of cardamom",
        groups: ["millets"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Banana or Papaya",
        note: "Soft ripe fruit; mash for infants under 12 m",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Moong Dal Khichdi + Spinach Sabzi",
        note: "Rice & moong dal cooked soft; pair with lightly spiced palak",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Dahi with Jaggery",
        note: "Plain curd lightly sweetened; provides probiotics & calcium",
        groups: ["milk_curd"],
      },
      dinner: {
        label: "Dinner",
        dish: "Jowar Roti + Methi Dal",
        note: "Soft jowar flatbread with fenugreek-flavoured toor dal",
        groups: ["millets", "pulses", "greens"],
      },
    },
    // Day 2
    {
      breakfast: {
        label: "Breakfast",
        dish: "Upma with Moringa Leaves",
        note: "Semolina upma enriched with drumstick leaves for iron & calcium",
        groups: ["greens"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Chikoo (Sapodilla) or Guava",
        note: "Rich in Vitamin C; peel and de-seed for young children",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Rajma Chawal + Raita",
        note: "Kidney beans in mild tomato gravy; curd-based raita on side",
        groups: ["pulses", "milk_curd"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Buttermilk (Chhaas) + Roasted Chana",
        note: "Spiced buttermilk with cumin; chana for plant protein",
        groups: ["milk_curd", "pulses"],
      },
      dinner: {
        label: "Dinner",
        dish: "Bajra Khichdi + Amaranth Stir-fry",
        note: "Pearl millet & rice one-pot meal; rajgira sabzi alongside",
        groups: ["millets", "greens"],
      },
    },
    // Day 3
    {
      breakfast: {
        label: "Breakfast",
        dish: "Paneer Paratha (soft, ghee-roasted)",
        note: "Whole-wheat flatbread stuffed with crumbled paneer; high calcium",
        groups: ["milk_curd"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Amla Murabba or Fresh Amla",
        note: "Indian gooseberry — highest natural Vitamin C source",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Chana Masala + Methi Roti",
        note: "Chickpea curry with mild spices; fenugreek-enriched flatbread",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Ragi Ladoo",
        note: "Finger millet balls with jaggery & ghee; energy-dense snack",
        groups: ["millets"],
      },
      dinner: {
        label: "Dinner",
        dish: "Dal Palak + Rice",
        note: "Lentil soup with spinach; soft-cooked rice; drizzle of ghee",
        groups: ["pulses", "greens", "milk_curd"],
      },
    },
  ],

  eggetarian: [
    // Day 1
    {
      breakfast: {
        label: "Breakfast",
        dish: "Boiled Egg + Ragi Porridge",
        note: "One soft-boiled egg alongside finger millet porridge",
        groups: ["eggs", "millets"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Banana or Papaya",
        note: "Soft ripe fruit; mash for infants under 12 m",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Moong Dal Khichdi + Spinach Sabzi",
        note: "Rice & moong dal cooked soft; pair with lightly spiced palak",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Dahi with Jaggery",
        note: "Plain curd lightly sweetened; provides probiotics & calcium",
        groups: ["milk_curd"],
      },
      dinner: {
        label: "Dinner",
        dish: "Egg Curry + Jowar Roti",
        note: "Soft-boiled eggs in mild tomato-onion gravy; jowar flatbread",
        groups: ["eggs", "millets"],
      },
    },
    // Day 2
    {
      breakfast: {
        label: "Breakfast",
        dish: "Scrambled Egg with Moringa + Toast",
        note: "Soft scrambled egg with drumstick leaf powder stirred in",
        groups: ["eggs", "greens"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Guava or Chikoo",
        note: "Rich in Vitamin C; peel and de-seed for young children",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Rajma Chawal + Raita",
        note: "Kidney beans in mild tomato gravy; curd-based raita on side",
        groups: ["pulses", "milk_curd"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Buttermilk + Roasted Chana",
        note: "Spiced buttermilk with cumin; chana for plant protein",
        groups: ["milk_curd", "pulses"],
      },
      dinner: {
        label: "Dinner",
        dish: "Bajra Khichdi + Amaranth Stir-fry",
        note: "Pearl millet & rice one-pot meal; rajgira sabzi alongside",
        groups: ["millets", "greens"],
      },
    },
    // Day 3
    {
      breakfast: {
        label: "Breakfast",
        dish: "Egg Dosa + Coconut Chutney",
        note: "Thin rice crepe with egg cooked inside; coconut chutney",
        groups: ["eggs"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Amla or Fresh Fruit",
        note: "Indian gooseberry — highest natural Vitamin C source",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Chana Masala + Methi Roti",
        note: "Chickpea curry with mild spices; fenugreek-enriched flatbread",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Ragi Ladoo",
        note: "Finger millet balls with jaggery & ghee; energy-dense snack",
        groups: ["millets"],
      },
      dinner: {
        label: "Dinner",
        dish: "Dal Palak + Rice + Boiled Egg",
        note: "Lentil soup with spinach; one boiled egg for complete protein",
        groups: ["pulses", "greens", "eggs"],
      },
    },
  ],

  non_vegetarian: [
    // Day 1
    {
      breakfast: {
        label: "Breakfast",
        dish: "Boiled Egg + Ragi Porridge",
        note: "One soft-boiled egg alongside finger millet porridge",
        groups: ["eggs", "millets"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Banana or Papaya",
        note: "Soft ripe fruit; mash for infants under 12 m",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Chicken Khichdi + Spinach",
        note: "Soft rice-moong one-pot with shredded chicken; palak on side",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Dahi with Jaggery",
        note: "Plain curd lightly sweetened; probiotics & calcium",
        groups: ["milk_curd"],
      },
      dinner: {
        label: "Dinner",
        dish: "Fish Curry + Jowar Roti",
        note: "Mild fish curry (rohu/catla) in tomato-turmeric gravy; jowar roti",
        groups: ["millets"],
      },
    },
    // Day 2
    {
      breakfast: {
        label: "Breakfast",
        dish: "Scrambled Egg with Moringa + Toast",
        note: "Soft scrambled egg with drumstick leaf powder stirred in",
        groups: ["eggs", "greens"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Guava or Chikoo",
        note: "Rich in Vitamin C; peel and de-seed for young children",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Dal + Rice + Liver Stir-fry",
        note: "Chicken/goat liver (small portion) — excellent iron source",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Buttermilk + Roasted Chana",
        note: "Spiced buttermilk with cumin; chana for plant protein",
        groups: ["milk_curd", "pulses"],
      },
      dinner: {
        label: "Dinner",
        dish: "Bajra Khichdi + Methi Chicken",
        note: "Pearl millet khichdi; fenugreek-spiced chicken curry (mild)",
        groups: ["millets", "greens"],
      },
    },
    // Day 3
    {
      breakfast: {
        label: "Breakfast",
        dish: "Egg Paratha + Raita",
        note: "Whole-wheat flatbread with egg; curd-based raita",
        groups: ["eggs", "milk_curd"],
      },
      mid_morning: {
        label: "Mid-Morning",
        dish: "Amla or Fresh Fruit",
        note: "Indian gooseberry — highest natural Vitamin C source",
        groups: ["fruits"],
      },
      lunch: {
        label: "Lunch",
        dish: "Chana Masala + Chicken + Methi Roti",
        note: "Chickpea & chicken curry; fenugreek-enriched flatbread",
        groups: ["pulses", "greens"],
      },
      evening: {
        label: "Evening Snack",
        dish: "Ragi Ladoo",
        note: "Finger millet balls with jaggery & ghee; energy-dense snack",
        groups: ["millets"],
      },
      dinner: {
        label: "Dinner",
        dish: "Fish / Egg Curry + Dal + Rice",
        note: "Complete meal with plant & animal protein; drizzle of ghee",
        groups: ["pulses", "eggs"],
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Food group badge meta
// ─────────────────────────────────────────────────────────────────────────────

const FOOD_GROUP_META: Record<
  FoodGroupKey,
  { label: string; color: string; bg: string; border: string }
> = {
  pulses:    { label: "Pulses",      color: "text-amber-800",   bg: "bg-amber-50",   border: "border-amber-300" },
  greens:    { label: "Greens",      color: "text-emerald-800", bg: "bg-emerald-50", border: "border-emerald-300" },
  milk_curd: { label: "Milk/Curd",   color: "text-sky-800",     bg: "bg-sky-50",     border: "border-sky-300" },
  fruits:    { label: "Fruits",      color: "text-pink-800",    bg: "bg-pink-50",    border: "border-pink-300" },
  eggs:      { label: "Eggs",        color: "text-yellow-800",  bg: "bg-yellow-50",  border: "border-yellow-300" },
  millets:   { label: "Millets",     color: "text-teal-800",    bg: "bg-teal-50",    border: "border-teal-300" },
};

const SLOT_ORDER: (keyof DayPlan)[] = [
  "breakfast",
  "mid_morning",
  "lunch",
  "evening",
  "dinner",
];

// ─────────────────────────────────────────────────────────────────────────────
// Age-band helper
// ─────────────────────────────────────────────────────────────────────────────

function agePortionNote(ageMonths: number): string {
  if (ageMonths < 12) return "6–12 m: mashed/pureed, small portions (~2–3 tbsp per slot)";
  if (ageMonths < 24) return "12–24 m: mashed/soft-chopped, ~¼ adult serving per slot";
  if (ageMonths < 60) return "2–5 yr: soft-cooked, ~⅓–½ adult serving per slot";
  return "5+ yr: regular serving sizes; encourage self-feeding";
}

// ─────────────────────────────────────────────────────────────────────────────
// Determine which food groups are deficient given the assessment
// ─────────────────────────────────────────────────────────────────────────────

function deficientGroups(assessment: NutritionAssessment): FoodGroupKey[] {
  // Prefer direct boolean flags from the assessment when present
  const hasDirect =
    assessment.consumes_pulses !== undefined ||
    assessment.consumes_greens !== undefined ||
    assessment.consumes_milk_curd !== undefined ||
    assessment.consumes_fruits !== undefined ||
    assessment.consumes_eggs !== undefined ||
    assessment.consumes_millets !== undefined;

  if (hasDirect) {
    const deficient: FoodGroupKey[] = [];
    if (!assessment.consumes_pulses)   deficient.push("pulses");
    if (!assessment.consumes_greens)   deficient.push("greens");
    if (!assessment.consumes_milk_curd) deficient.push("milk_curd");
    if (!assessment.consumes_fruits)   deficient.push("fruits");
    if (!assessment.consumes_eggs)     deficient.push("eggs");
    if (!assessment.consumes_millets)  deficient.push("millets");
    return deficient;
  }

  // Fallback: infer from free-text in explanation items & recommendations
  const text = [
    ...assessment.explanation_items.map((i) => i.indicator + " " + i.reason),
    ...assessment.recommendations,
  ]
    .join(" ")
    .toLowerCase();

  const deficient: FoodGroupKey[] = [];
  if (/pulse|dal|lentil|legume|chana|rajma/.test(text))             deficient.push("pulses");
  if (/green|leafy|spinach|methi|palak|moringa|amaranth/.test(text)) deficient.push("greens");
  if (/milk|curd|dahi|dairy|calcium|paneer|buttermilk/.test(text))  deficient.push("milk_curd");
  if (/fruit|vitamin c|amla|banana|papaya|guava/.test(text))        deficient.push("fruits");
  if (/egg/.test(text))                                              deficient.push("eggs");
  if (/millet|ragi|jowar|bajra|finger millet/.test(text))           deficient.push("millets");
  return deficient;
}


// ─────────────────────────────────────────────────────────────────────────────
// Smart Meal Planner Card Component
// ─────────────────────────────────────────────────────────────────────────────

interface SmartMealPlannerProps {
  assessment: NutritionAssessment;
  child: ChildSummary | null;
}

function SmartMealPlannerCard({ assessment, child }: SmartMealPlannerProps) {
  const [activeDay, setActiveDay] = useState<0 | 1 | 2>(0);

  // Resolve dietary preference — default to vegetarian if unknown
  const rawPref = child?.dietary_preference ?? "vegetarian";
  const pref: "vegetarian" | "eggetarian" | "non_vegetarian" =
    rawPref === "eggetarian" || rawPref === "non_vegetarian" ? rawPref : "vegetarian";

  const plan = MEAL_PLAN_DATA[pref][activeDay];
  const isHighRisk = assessment.risk_level === "high";
  const deficient = deficientGroups(assessment);
  const ageMonths = child?.age_months ?? 0;

  return (
    <Card className="overflow-hidden p-0">
      {/* ── Teal gradient header ── */}
      <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#0D9488] to-[#0284C7] px-5 py-4">
        <Sparkles className="h-5 w-5 text-white/90" />
        <div>
          <h3 className="text-sm font-bold text-white">Smart Meal Planner</h3>
          <p className="text-[11px] text-white/80">
            AI-assisted 3-day Indian meal plan — adapted to child profile &amp; dietary gaps
          </p>
        </div>
        {isHighRisk && (
          <span className="ml-auto rounded-full border border-white/40 bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white">
            HIGH RISK — Emphasis mode
          </span>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* ── Age-portion note ── */}
        {child && (
          <div className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50/60 px-3 py-2 text-[11px] text-sky-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            {agePortionNote(ageMonths)}
          </div>
        )}

        {/* ── Deficiency highlight (HIGH risk only) ── */}
        {isHighRisk && deficient.length > 0 && (
          <div className="rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-2 text-[11px] text-rose-900">
            <strong>Deficient food groups to prioritise:</strong>{" "}
            {deficient.map((g) => FOOD_GROUP_META[g].label).join(", ")}
          </div>
        )}

        {/* ── Day tabs ── */}
        <div className="flex gap-2">
          {(["Day 1", "Day 2", "Day 3"] as const).map((label, idx) => (
            <button
              key={label}
              onClick={() => setActiveDay(idx as 0 | 1 | 2)}
              className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeDay === idx
                  ? "border-[#0D9488] bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ── Meal slots ── */}
        <div className="space-y-3">
          {SLOT_ORDER.map((slotKey) => {
            const slot: MealSlot = plan[slotKey];
            const isDeficientSlot =
              isHighRisk && slot.groups.some((g) => deficient.includes(g));
            return (
              <div
                key={slotKey}
                className={`rounded-xl border p-3.5 text-xs transition-shadow ${
                  isDeficientSlot
                    ? "border-rose-200 bg-rose-50/40 shadow-sm"
                    : "border-slate-100 bg-slate-50/60"
                }`}
              >
                {/* Row 1: icon + label + dish */}
                <div className="flex items-start gap-2.5">
                  <UtensilsCrossed
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      isDeficientSlot ? "text-rose-500" : "text-[#0D9488]"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {slot.label}
                      </span>
                      {/* Dietary icon hint */}
                      {slot.groups.includes("eggs") ? (
                        <Egg className="h-3 w-3 text-yellow-500" />
                      ) : !slot.groups.includes("eggs") &&
                        pref === "vegetarian" ? (
                        <Leaf className="h-3 w-3 text-emerald-500" />
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-bold text-[#0F2942]">{slot.dish}</p>
                    <p className="mt-0.5 text-slate-500">{slot.note}</p>
                  </div>
                </div>

                {/* Row 2: food group badges */}
                <div className="mt-2.5 flex flex-wrap gap-1.5 pl-6">
                  {slot.groups.map((g) => {
                    const meta = FOOD_GROUP_META[g];
                    const isGap = isHighRisk && deficient.includes(g);
                    return (
                      <span
                        key={g}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          isGap
                            ? "border-rose-400 bg-rose-100 text-rose-800"
                            : `${meta.bg} ${meta.border} ${meta.color}`
                        }`}
                      >
                        {isGap ? `↑ ${meta.label}` : meta.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Advisory disclaimer ── */}
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-900">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            <strong>Advisory only.</strong> Meal plan is advisory only. Consult a nutritionist for clinical dietary prescriptions.
          </span>
        </div>
      </div>
    </Card>
  );
}
