import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Baby,
  BookHeart,
  CalendarDays,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Link2,
  Pill,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Stethoscope,
  Syringe,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Modal,
  Skeleton,
  StatusBadge,
  statusToTone,
} from "@/components/ui/primitives";
import { addDaysIso } from "@/data/vaccines";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { Centre, ChildSummary, MaternalBloodTest, MCPCard, PreviousChildInfo, VaccinationRecord } from "@/types";

type CardTab = "mother" | "blood_and_mom_vax" | "child_vaccines" | "child_nutrition";
type VaccineFilter = "all" | "birth" | "pending" | "given";

function makeBlankPrevChild(idx: number): PreviousChildInfo {
  return {
    name: `Child ${idx + 1}`,
    age_or_dob: "",
    gender: "female",
    living_status: "living",
    notes: "",
  };
}

function resizePreviousChildren(current: PreviousChildInfo[], count: number): PreviousChildInfo[] {
  const safeCount = Math.max(0, Math.min(10, count));
  if (current.length === safeCount) return current;
  if (current.length > safeCount) return current.slice(0, safeCount);
  const next = [...current];
  while (next.length < safeCount) {
    next.push(makeBlankPrevChild(next.length));
  }
  return next;
}

export function MCPCardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();

  const [cards, setCards] = useState<MCPCard[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [childrenList, setChildrenList] = useState<ChildSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<CardTab>("mother");
  const [vaxFilter, setVaxFilter] = useState<VaccineFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [bloodTestOpen, setBloodTestOpen] = useState(false);
  const [linkChildOpen, setLinkChildOpen] = useState(false);

  // Create Mother / MCP Card form state
  const [newMotherName, setNewMotherName] = useState("");
  const [newMotherAge, setNewMotherAge] = useState("25");
  const [newMotherPhone, setNewMotherPhone] = useState("");
  const [newBloodGroup, setNewBloodGroup] = useState("O+");
  const [newHeightCm, setNewHeightCm] = useState("154");
  const [newWeightKg, setNewWeightKg] = useState("52");
  const [newLmpDate, setNewLmpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newGravida, setNewGravida] = useState("1");
  const [newMiscarriages, setNewMiscarriages] = useState("0");
  const [newPrevCount, setNewPrevCount] = useState(0);
  const [newPrevChildren, setNewPrevChildren] = useState<PreviousChildInfo[]>([]);
  const [newHasLowHb, setNewHasLowHb] = useState(false);
  const [newHasBoneProblem, setNewHasBoneProblem] = useState(false);
  const [newCentreId, setNewCentreId] = useState("");
  const [newLinkedChildId, setNewLinkedChildId] = useState("");
  const [newHighRiskNotes, setNewHighRiskNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // BP, Diabetes & Urine test form state
  const [btDate, setBtDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [btTrimester, setBtTrimester] = useState("1");
  const [btBpSys, setBtBpSys] = useState("118");
  const [btBpDia, setBtBpDia] = useState("76");
  const [btGluType, setBtGluType] = useState<"2hr_ogtt_75g" | "fasting" | "random">("2hr_ogtt_75g");
  const [btGlucose, setBtGlucose] = useState("115");
  const [btUrineAlbumin, setBtUrineAlbumin] = useState<MaternalBloodTest["urine_albumin"]>("negative");
  const [btUrineSugar, setBtUrineSugar] = useState<MaternalBloodTest["urine_sugar"]>("negative");
  const [btNotes, setBtNotes] = useState("");

  // Link child state
  const [linkChildId, setLinkChildId] = useState("");

  // Editable Maternal conditions & previous history on selected card
  const [editMiscarriages, setEditMiscarriages] = useState("0");
  const [editPrevCount, setEditPrevCount] = useState(0);
  const [editPrevChildren, setEditPrevChildren] = useState<PreviousChildInfo[]>([]);
  const [editLowHb, setEditLowHb] = useState(false);
  const [editBoneProblem, setEditBoneProblem] = useState(false);
  const [editIronMed, setEditIronMed] = useState(false);
  const [editCalciumMed, setEditCalciumMed] = useState(false);

  // Editable child nutrition state
  const [bf1Hr, setBf1Hr] = useState(false);
  const [exBfMonths, setExBfMonths] = useState("0");
  const [compFeeding, setCompFeeding] = useState(false);
  const [vitADoses, setVitADoses] = useState("0");
  const [ifaSyrup, setIfaSyrup] = useState(false);
  const [nutNotes, setNutNotes] = useState("");

  const loadAll = async (preserveId?: number) => {
    setLoading(true);
    try {
      const [cardsRes, centresRes, childrenRes] = await Promise.all([
        apiRequest<{ items: MCPCard[] }>("/mcp-cards"),
        apiRequest<{ centres: Centre[] }>("/centres"),
        apiRequest<{ items: ChildSummary[] }>("/children?page_size=100"),
      ]);
      setCards(cardsRes.items);
      setCentres(centresRes.centres);
      setChildrenList(childrenRes.items);

      if (centresRes.centres.length > 0 && !newCentreId) {
        const awc = centresRes.centres.find((c) => c.centre_type === "anganwadi") || centresRes.centres[0];
        setNewCentreId(String(awc.id));
      }

      const paramCardId = searchParams.get("cardId");
      const paramChildId = searchParams.get("childId");
      const paramTab = searchParams.get("tab") as CardTab | null;

      if (paramTab && ["mother", "blood_and_mom_vax", "child_vaccines", "child_nutrition"].includes(paramTab)) {
        setActiveTab(paramTab);
      }
      if (searchParams.get("new") === "1") {
        if (paramChildId) setNewLinkedChildId(paramChildId);
        setCreateOpen(true);
      }

      if (preserveId) {
        setSelectedId(preserveId);
      } else if (paramCardId && cardsRes.items.some((c) => c.id === Number(paramCardId))) {
        setSelectedId(Number(paramCardId));
      } else if (paramChildId) {
        const matched = cardsRes.items.find((c) => c.child_id === Number(paramChildId));
        if (matched) setSelectedId(matched.id);
        else if (cardsRes.items.length > 0) setSelectedId(cardsRes.items[0].id);
      } else if (cardsRes.items.length > 0 && !selectedId) {
        setSelectedId(cardsRes.items[0].id);
      }
    } catch (err) {
      addToast("Could not load MCP Cards", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedId) || null,
    [cards, selectedId]
  );

  useEffect(() => {
    if (!selectedCard) return;
    setEditMiscarriages(String(selectedCard.mother.miscarriages ?? 0));
    const count = selectedCard.mother.previous_children_count ?? selectedCard.mother.previous_children?.length ?? 0;
    setEditPrevCount(count);
    setEditPrevChildren(resizePreviousChildren(selectedCard.mother.previous_children || [], count));
    setEditLowHb(Boolean(selectedCard.mother.has_low_hemoglobin));
    setEditBoneProblem(Boolean(selectedCard.mother.has_bone_problem));
    setEditIronMed(Boolean(selectedCard.mother.iron_medication_provided));
    setEditCalciumMed(Boolean(selectedCard.mother.calcium_medication_provided));

    setBf1Hr(selectedCard.child_nutrition.breastfed_within_1hr);
    setExBfMonths(String(selectedCard.child_nutrition.exclusive_breastfeeding_months));
    setCompFeeding(selectedCard.child_nutrition.complementary_feeding_started);
    setVitADoses(String(selectedCard.child_nutrition.vitamin_a_doses_given));
    setIfaSyrup(selectedCard.child_nutrition.ifa_syrup_active);
    setNutNotes(selectedCard.child_nutrition.nutrition_notes || "");
  }, [selectedCard]);

  const filteredCards = useMemo(() => {
    if (!search.trim()) return cards;
    const q = search.trim().toLowerCase();
    return cards.filter(
      (c) =>
        c.mother.name.toLowerCase().includes(q) ||
        c.mcp_uid.toLowerCase().includes(q) ||
        (c.child && c.child.full_name.toLowerCase().includes(q))
    );
  }, [cards, search]);

  const filteredChildVaccines = useMemo(() => {
    if (!selectedCard) return [];
    const list = selectedCard.child_vaccinations;
    if (vaxFilter === "birth") return list.filter((v) => v.age_milestone.toLowerCase().includes("birth"));
    if (vaxFilter === "pending") return list.filter((v) => v.status === "due" || v.status === "overdue");
    if (vaxFilter === "given") return list.filter((v) => v.status === "given");
    return list;
  }, [selectedCard, vaxFilter]);

  const unlinkedChildren = useMemo(() => {
    const linkedIds = new Set(cards.map((c) => c.child_id).filter(Boolean));
    return childrenList.filter((ch) => !linkedIds.has(ch.id));
  }, [cards, childrenList]);

  const replaceCardInState = (updated: MCPCard) => {
    setCards((prev) => {
      const idx = prev.findIndex((c) => c.id === updated.id);
      if (idx === -1) return [updated, ...prev];
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
    setSelectedId(updated.id);
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMotherName.trim() || !newMotherPhone.trim() || !newCentreId) {
      addToast("Missing Fields", "Please fill mother name, phone, and centre.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const created = await apiRequest<MCPCard>("/mcp-cards", {
        method: "POST",
        body: JSON.stringify({
          centre_id: Number(newCentreId),
          child_id: newLinkedChildId ? Number(newLinkedChildId) : null,
          mother_name: newMotherName.trim(),
          mother_age: Number(newMotherAge || 24),
          mother_phone: newMotherPhone.trim(),
          blood_group: newBloodGroup,
          mother_height_cm: newHeightCm ? Number(newHeightCm) : null,
          pre_pregnancy_weight_kg: newWeightKg ? Number(newWeightKg) : null,
          lmp_date: newLmpDate,
          gravida: Number(newGravida || 1),
          parity: newPrevCount,
          miscarriages: Number(newMiscarriages || 0),
          previous_children_count: newPrevCount,
          previous_children: newPrevChildren.map((ch, idx) => ({
            ...ch,
            name: ch.name.trim() || `Child ${idx + 1}`,
          })),
          has_low_hemoglobin: newHasLowHb,
          has_bone_problem: newHasBoneProblem,
          iron_medication_provided: newHasLowHb,
          calcium_medication_provided: newHasBoneProblem,
          pregnancy_status: newLinkedChildId ? "delivered" : "pregnant",
          high_risk_notes: newHighRiskNotes.trim(),
        }),
      });
      replaceCardInState(created);
      setCreateOpen(false);
      setNewMotherName("");
      setNewMotherPhone("");
      setNewMiscarriages("0");
      setNewPrevCount(0);
      setNewPrevChildren([]);
      setNewHasLowHb(false);
      setNewHasBoneProblem(false);
      setNewLinkedChildId("");
      setNewHighRiskNotes("");
      addToast("MCP Card Created", `${created.mcp_uid} registered for ${created.mother.name}.`, "success");
    } catch (err) {
      addToast("Creation Failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveMotherHistoryAndMeds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest<MCPCard>(`/mcp-cards/${selectedCard.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          miscarriages: Number(editMiscarriages || 0),
          previous_children_count: editPrevCount,
          previous_children: editPrevChildren,
          has_low_hemoglobin: editLowHb,
          has_bone_problem: editBoneProblem,
          iron_medication_provided: editIronMed,
          calcium_medication_provided: editCalciumMed,
        }),
      });
      replaceCardInState(updated);
      addToast("Mother Section Updated", "Pregnancy history, previous children, and Iron/Calcium medications saved.", "success");
    } catch (err) {
      addToast("Update Failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBloodTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest<MCPCard>(`/mcp-cards/${selectedCard.id}/blood-tests`, {
        method: "POST",
        body: JSON.stringify({
          test_date: btDate,
          trimester: Number(btTrimester),
          bp_systolic: Number(btBpSys),
          bp_diastolic: Number(btBpDia),
          glucose_test_type: btGluType,
          blood_glucose_mg_dl: Number(btGlucose),
          urine_albumin: btUrineAlbumin,
          urine_sugar: btUrineSugar,
          notes: btNotes.trim(),
        }),
      });
      replaceCardInState(updated);
      setBloodTestOpen(false);
      setBtNotes("");
      addToast("Checkup Logged", "BP, Diabetes & Urine test recorded on MCP Card.", "success");
    } catch (err) {
      addToast("Could not log test", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVaccineToggle = async (vax: VaccinationRecord, nextStatus: VaccinationRecord["status"]) => {
    if (!selectedCard) return;
    try {
      const updated = await apiRequest<MCPCard>(`/mcp-cards/${selectedCard.id}/vaccinations/${vax.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          given_date: nextStatus === "given" ? new Date().toISOString().slice(0, 10) : null,
        }),
      });
      replaceCardInState(updated);
      addToast("Vaccine Updated", `${vax.vaccine_name} marked as ${nextStatus}.`, "success");
    } catch (err) {
      addToast("Update Failed", err instanceof Error ? err.message : "Error", "error");
    }
  };

  const handleLinkChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard || !linkChildId) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest<MCPCard>(`/mcp-cards/${selectedCard.id}`, {
        method: "PATCH",
        body: JSON.stringify({ child_id: Number(linkChildId), pregnancy_status: "delivered" }),
      });
      replaceCardInState(updated);
      setLinkChildOpen(false);
      setLinkChildId("");
      setActiveTab("child_vaccines");
      addToast("Child Linked", "BCG, OPV, Pentavalent & MR vaccines generated on MCP Card.", "success");
    } catch (err) {
      addToast("Link Failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveNutrition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest<MCPCard>(`/mcp-cards/${selectedCard.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          breastfed_within_1hr: bf1Hr,
          exclusive_breastfeeding_months: Number(exBfMonths || 0),
          complementary_feeding_started: compFeeding,
          vitamin_a_doses_given: Number(vitADoses || 0),
          ifa_syrup_active: ifaSyrup,
          nutrition_notes: nutNotes.trim(),
        }),
      });
      replaceCardInState(updated);
      addToast("Nutrition Saved", "Child IYCF & micronutrient tracking updated on MCP Card.", "success");
    } catch (err) {
      addToast("Save Failed", err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Print-only MCP Card */}
      {selectedCard && (
        <div className="hidden print:block p-6 text-xs text-[#0F2942]">
          <div className="mb-4 flex items-center justify-between border-b-2 border-[#0D9488] pb-3">
            <div>
              <h1 className="text-xl font-extrabold">MOTHER &amp; CHILD PROTECTION (MCP) CARD</h1>
              <p className="text-slate-600">POSHANPULSE • ICDS Anganwadi &amp; Health Record</p>
            </div>
            <div className="text-right">
              <div className="font-mono font-bold">{selectedCard.mcp_uid}</div>
              <div>{selectedCard.centre_name}</div>
            </div>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div className="rounded border p-3">
              <h2 className="mb-1 font-bold uppercase text-[#0D9488]">Mother &amp; Pregnancy Details</h2>
              <p><strong>Name:</strong> {selectedCard.mother.name} (Age {selectedCard.mother.age})</p>
              <p><strong>Phone:</strong> {selectedCard.mother.phone} | <strong>Blood Group:</strong> {selectedCard.mother.blood_group}</p>
              <p><strong>LMP:</strong> {selectedCard.mother.lmp_date} | <strong>EDD:</strong> {selectedCard.mother.edd_date}</p>
              <p>
                <strong>Gravida:</strong> {selectedCard.mother.gravida} |{" "}
                <strong>Previous Children:</strong> {selectedCard.mother.previous_children_count} |{" "}
                <strong>Miscarriages:</strong> {selectedCard.mother.miscarriages}
              </p>
              <p>
                <strong>Medications:</strong>{" "}
                {selectedCard.mother.iron_medication_provided ? "Iron Medication Provided" : "No Iron Flag"} |{" "}
                {selectedCard.mother.calcium_medication_provided ? "Calcium Medication Provided" : "No Calcium Flag"}
              </p>
            </div>
            <div className="rounded border p-3">
              <h2 className="mb-1 font-bold uppercase text-[#0D9488]">Child &amp; Nutrition Summary</h2>
              {selectedCard.child ? (
                <>
                  <p><strong>Child:</strong> {selectedCard.child.full_name} ({selectedCard.child.child_uid})</p>
                  <p><strong>DOB:</strong> {selectedCard.child.date_of_birth} ({selectedCard.child.age_months}m)</p>
                  <p><strong>Growth:</strong> {selectedCard.child.latest_growth_status.replace(/_/g, " ")} | <strong>Nutrition Risk:</strong> {selectedCard.child.latest_nutrition_risk}</p>
                  <p><strong>Vitamin A Doses:</strong> {selectedCard.child_nutrition.vitamin_a_doses_given} | <strong>Exclusive BF:</strong> {selectedCard.child_nutrition.exclusive_breastfeeding_months}m</p>
                </>
              ) : (
                <p>Child not linked yet (Antenatal / Pregnancy Stage).</p>
              )}
            </div>
          </div>
          {selectedCard.latest_blood_test && (
            <div className="mb-4 rounded border p-3">
              <h2 className="mb-1 font-bold uppercase text-[#0D9488]">Latest Maternal BP, Diabetes &amp; Urine Tests</h2>
              <p>
                <strong>Blood Pressure:</strong> {selectedCard.latest_blood_test.bp_systolic}/{selectedCard.latest_blood_test.bp_diastolic} mmHg ({selectedCard.latest_blood_test.bp_status.replace(/_/g, " ")}) |{" "}
                <strong>Diabetes ({selectedCard.latest_blood_test.glucose_test_type}):</strong> {selectedCard.latest_blood_test.blood_glucose_mg_dl} mg/dL ({selectedCard.latest_blood_test.diabetes_status.replace(/_/g, " ")}) |{" "}
                <strong>Urine Test:</strong> Albumin {selectedCard.latest_blood_test.urine_albumin}, Sugar {selectedCard.latest_blood_test.urine_sugar} ({selectedCard.latest_blood_test.urine_test_status.replace(/_/g, " ")})
              </p>
            </div>
          )}
          <div className="rounded border p-3">
            <h2 className="mb-2 font-bold uppercase text-[#0D9488]">Vaccination Record (BCG, OPV, Pentavalent, MR &amp; Mother Td)</h2>
            <p className="mb-1"><strong>Mother Vaccines:</strong> {selectedCard.mother_vaccinations.map((v) => `${v.vaccine_name}: ${v.status.toUpperCase()}`).join(" • ")}</p>
            <p><strong>Child Vaccines:</strong> {selectedCard.child_vaccinations.map((v) => `${v.vaccine_name}: ${v.status.toUpperCase()}`).join(" • ")}</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center print:hidden">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">
            Mother &amp; Child Protection (MCP) Card
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Track pregnancy history (including miscarriages &amp; previous children), BP, diabetes &amp; urine tests, Iron &amp; Calcium medications, child nutrition, and BCG / OPV / Pentavalent / MR vaccines.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedCard && (
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 text-slate-600" />
              Print MCP Card
            </Button>
          )}
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Register Mother / New MCP Card
          </Button>
        </div>
      </div>

      {/* Government Doctor Twice-a-Week Visit Banner */}
      <Card className="border-sky-200 bg-gradient-to-r from-sky-50 via-white to-teal-50 p-4 print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0284C7] text-white">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F2942]">
                Government Doctor Visits — Twice a Week at Anganwadi Centre
              </h2>
              <p className="text-xs text-slate-600">
                Dedicated weekly clinic days: one visit for pregnant mothers and one visit for children.
              </p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#0284C7]" />
              <div>
                <p className="font-bold text-[#0F2942]">Tuesday • Mother ANC Day</p>
                <p className="text-[11px] text-slate-500">BP &amp; Diabetes test, Iron &amp; Calcium meds, Td shots</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#0D9488]" />
              <div>
                <p className="font-bold text-[#0F2942]">Friday • Child Health Day</p>
                <p className="text-[11px] text-slate-500">BCG, Pentavalent, OPV, MR vaccines &amp; nutrition check</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Split View */}
      <div className="grid gap-5 lg:grid-cols-12 print:hidden">
        {/* Left List */}
        <Card className="p-4 lg:col-span-4">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mother, child, or MCP ID..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs focus:border-[#0D9488] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
            {filteredCards.length === 0 ? (
              <EmptyState
                icon={<HeartPulse className="h-5 w-5" />}
                title="No MCP Cards Found"
                description="Register a mother at the start of pregnancy or link a child to create an MCP Card."
              />
            ) : (
              filteredCards.map((c) => {
                const isSelected = c.id === selectedId;
                const btFlag =
                  c.latest_blood_test &&
                  (c.latest_blood_test.bp_status === "high_bp_risk" ||
                    c.latest_blood_test.diabetes_status !== "normal");
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#0D9488] bg-teal-50/60 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F2942]">{c.mother.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{c.mcp_uid}</p>
                      </div>
                      <StatusBadge
                        tone={c.mother.pregnancy_status === "pregnant" ? "sky" : "mint"}
                      >
                        {c.mother.pregnancy_status === "pregnant"
                          ? `Pregnant (${c.mother.gestational_weeks ?? 0}w)`
                          : "Delivered"}
                      </StatusBadge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5">
                        <Baby className="h-3 w-3 text-[#0D9488]" />
                        {c.child ? c.child.full_name : "Expecting / Pre-birth"}
                      </span>
                      {btFlag && <StatusBadge tone="coral">BP / Diabetes Flag</StatusBadge>}
                      {(c.mother.iron_medication_provided || c.mother.calcium_medication_provided) && (
                        <StatusBadge tone="amber">Iron / Calcium Meds</StatusBadge>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Prev Kids: {c.mother.previous_children_count} • Misc: {c.mother.miscarriages}</span>
                      <span>
                        Child Vax: {c.vaccine_summary.child_given}/{c.vaccine_summary.child_total}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right Detail Panel */}
        <div className="space-y-4 lg:col-span-8">
          {!selectedCard ? (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Select an MCP Card"
              description="Choose a Mother & Child Protection card from the list or register a new mother."
            />
          ) : (
            <>
              {/* Unified Card Summary Header */}
              <Card className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#0F2942] px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {selectedCard.mcp_uid}
                      </span>
                      <StatusBadge
                        tone={selectedCard.mother.pregnancy_status === "pregnant" ? "sky" : "mint"}
                      >
                        {selectedCard.mother.pregnancy_status.toUpperCase()}
                      </StatusBadge>
                      <span className="text-xs text-slate-500">{selectedCard.centre_name}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-extrabold text-[#0F2942]">
                      Mother: {selectedCard.mother.name}
                      {selectedCard.child && (
                        <span className="font-semibold text-[#0D9488]">
                          {" "}
                          • Child: {selectedCard.child.full_name}
                        </span>
                      )}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      LMP: <strong>{selectedCard.mother.lmp_date}</strong> • EDD:{" "}
                      <strong>{selectedCard.mother.edd_date}</strong> • Prev Children:{" "}
                      <strong>{selectedCard.mother.previous_children_count}</strong> • Miscarriages:{" "}
                      <strong>{selectedCard.mother.miscarriages}</strong>
                    </p>
                  </div>

                  {!selectedCard.child && (
                    <Button size="sm" variant="outline" onClick={() => setLinkChildOpen(true)}>
                      <Link2 className="h-4 w-4 text-[#0D9488]" />
                      Link Child After Birth
                    </Button>
                  )}
                </div>

                {/* Quick Summary Tiles */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Mother BP</p>
                    <p className="mt-1 text-base font-extrabold text-[#0F2942]">
                      {selectedCard.latest_blood_test
                        ? `${selectedCard.latest_blood_test.bp_systolic}/${selectedCard.latest_blood_test.bp_diastolic}`
                        : "Pending"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {selectedCard.latest_blood_test
                        ? `mmHg (${selectedCard.latest_blood_test.bp_status.replace(/_/g, " ")})`
                        : "No test yet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Diabetes / Glucose</p>
                    <p className="mt-1 text-base font-extrabold text-[#0F2942]">
                      {selectedCard.latest_blood_test
                        ? `${selectedCard.latest_blood_test.blood_glucose_mg_dl} mg/dL`
                        : "Pending"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {selectedCard.latest_blood_test?.diabetes_status === "gestational_diabetes_risk"
                        ? "GDM Risk Flagged"
                        : selectedCard.latest_blood_test
                        ? "Normal Range"
                        : "No test yet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Iron &amp; Calcium</p>
                    <p className="mt-1 text-xs font-extrabold text-[#0F2942]">
                      {selectedCard.mother.iron_medication_provided ? "Iron ✓" : "Iron —"} •{" "}
                      {selectedCard.mother.calcium_medication_provided ? "Calcium ✓" : "Calcium —"}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {selectedCard.mother.has_low_hemoglobin || selectedCard.mother.has_bone_problem
                        ? "Medications provided"
                        : "Routine ANC"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Child Vaccines (4)</p>
                    <p className="mt-1 text-base font-extrabold text-[#0F2942]">
                      {selectedCard.vaccine_summary.child_given} / {selectedCard.vaccine_summary.child_total}
                    </p>
                    <p className="text-[10px] text-slate-500">BCG, OPV, Pentavalent, MR</p>
                  </div>
                </div>
              </Card>

              {/* Tabs */}
              <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1">
                {[
                  { key: "mother", label: "Mother, History & Meds", icon: HeartPulse },
                  { key: "blood_and_mom_vax", label: "BP, Diabetes, Urine & Mom Vax", icon: Droplets },
                  { key: "child_vaccines", label: "Child Vaccines (4 Core)", icon: Syringe },
                  { key: "child_nutrition", label: "Child Nutrition & Growth", icon: BookHeart },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key as CardTab)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        activeTab === tab.key
                          ? "bg-white text-[#0D9488] shadow-sm"
                          : "text-slate-600 hover:text-[#0F2942]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: MOTHER, HISTORY, PREVIOUS CHILDREN & IRON/CALCIUM MEDICATIONS */}
              {activeTab === "mother" && (
                <div className="space-y-4">
                  <Card className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#0F2942]">
                        Early Pregnancy Registration &amp; Maternal Profile
                      </h3>
                      <StatusBadge tone="teal">MCP Section A</StatusBadge>
                    </div>
                    <div className="grid gap-3 text-xs sm:grid-cols-3">
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Mother Name &amp; Age</p>
                        <p className="mt-1 font-bold text-[#0F2942]">
                          {selectedCard.mother.name} ({selectedCard.mother.age} yrs)
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Start of Pregnancy (LMP)</p>
                        <p className="mt-1 font-bold text-[#0F2942]">{selectedCard.mother.lmp_date}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Expected Delivery (EDD)</p>
                        <p className="mt-1 font-bold text-[#0D9488]">{selectedCard.mother.edd_date}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Gravida / Miscarriages</p>
                        <p className="mt-1 font-bold text-[#0F2942]">
                          Gravida {selectedCard.mother.gravida} • Miscarriages: {selectedCard.mother.miscarriages}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Pre-pregnancy Weight / Height</p>
                        <p className="mt-1 font-bold text-[#0F2942]">
                          {selectedCard.mother.pre_pregnancy_weight_kg ?? "—"} kg /{" "}
                          {selectedCard.mother.height_cm ?? "—"} cm
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-slate-500">Blood Group &amp; Contact</p>
                        <p className="mt-1 font-bold text-[#0F2942]">
                          {selectedCard.mother.blood_group} • {selectedCard.mother.phone}
                        </p>
                      </div>
                    </div>
                  </Card>

                  {/* Editable Previous Children, Miscarriages & Iron/Calcium Medications */}
                  <Card className="p-5">
                    <form onSubmit={handleSaveMotherHistoryAndMeds} className="space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0F2942]">
                          Pregnancy History, Previous Children &amp; Maternal Medications
                        </h3>
                        <StatusBadge tone="amber">Iron &amp; Calcium Support</StatusBadge>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Number of Miscarriages
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={editMiscarriages}
                            onChange={(e) => setEditMiscarriages(e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Number of Previous Children (Select 0, 1, 2, 3...)
                          </label>
                          <select
                            value={editPrevCount}
                            onChange={(e) => {
                              const c = Number(e.target.value);
                              setEditPrevCount(c);
                              setEditPrevChildren((prev) => resizePreviousChildren(prev, c));
                            }}
                            className="h-9 w-full rounded-lg border border-slate-200 px-2"
                          >
                            {[0, 1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n === 0 ? "0 (First pregnancy / No previous child)" : `${n} ${n === 1 ? "Child" : "Children"}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Dynamic list of all previous children */}
                      {editPrevCount > 0 && (
                        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                          <p className="font-bold text-[#0F2942]">
                            Details of All Previous Children ({editPrevCount})
                          </p>
                          {editPrevChildren.map((ch, idx) => (
                            <div
                              key={idx}
                              className="grid gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-4"
                            >
                              <input
                                value={ch.name}
                                placeholder={`Child ${idx + 1} Name`}
                                onChange={(e) => {
                                  const next = [...editPrevChildren];
                                  next[idx] = { ...next[idx], name: e.target.value };
                                  setEditPrevChildren(next);
                                }}
                                className="h-8 rounded border border-slate-200 px-2"
                              />
                              <input
                                value={ch.age_or_dob}
                                placeholder="Age or DOB (e.g. 4 yrs)"
                                onChange={(e) => {
                                  const next = [...editPrevChildren];
                                  next[idx] = { ...next[idx], age_or_dob: e.target.value };
                                  setEditPrevChildren(next);
                                }}
                                className="h-8 rounded border border-slate-200 px-2"
                              />
                              <select
                                value={ch.gender}
                                onChange={(e) => {
                                  const next = [...editPrevChildren];
                                  next[idx] = { ...next[idx], gender: e.target.value as "male" | "female" };
                                  setEditPrevChildren(next);
                                }}
                                className="h-8 rounded border border-slate-200 px-2"
                              >
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                              </select>
                              <select
                                value={ch.living_status}
                                onChange={(e) => {
                                  const next = [...editPrevChildren];
                                  next[idx] = { ...next[idx], living_status: e.target.value as "living" | "deceased" };
                                  setEditPrevChildren(next);
                                }}
                                className="h-8 rounded border border-slate-200 px-2"
                              >
                                <option value="living">Living</option>
                                <option value="deceased">Deceased</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Low Hemoglobin -> Iron, Bone Problem -> Calcium */}
                      <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3.5 space-y-3">
                        <div className="flex items-center gap-2 font-bold text-[#0F2942]">
                          <Pill className="h-4 w-4 text-[#0D9488]" />
                          Maternal Conditions &amp; Provided Medications
                        </div>
                        <p className="text-[11px] text-slate-600">
                          Pregnant women with <strong>low hemoglobin</strong> receive <strong>Iron medication</strong>, and those with <strong>any bone problem</strong> receive <strong>Calcium medication</strong>.
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                            <label className="flex items-center gap-2 font-semibold text-[#0F2942]">
                              <input
                                type="checkbox"
                                checked={editLowHb}
                                onChange={(e) => {
                                  setEditLowHb(e.target.checked);
                                  if (e.target.checked) setEditIronMed(true);
                                }}
                                className="h-4 w-4 accent-[#0D9488]"
                              />
                              Low Hemoglobin Detected
                            </label>
                            <label className="flex items-center gap-2 text-slate-700">
                              <input
                                type="checkbox"
                                checked={editIronMed}
                                onChange={(e) => setEditIronMed(e.target.checked)}
                                className="h-4 w-4 accent-[#0D9488]"
                              />
                              Iron Medication Provided
                            </label>
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                            <label className="flex items-center gap-2 font-semibold text-[#0F2942]">
                              <input
                                type="checkbox"
                                checked={editBoneProblem}
                                onChange={(e) => {
                                  setEditBoneProblem(e.target.checked);
                                  if (e.target.checked) setEditCalciumMed(true);
                                }}
                                className="h-4 w-4 accent-[#0D9488]"
                              />
                              Bone / Joint Problem Reported
                            </label>
                            <label className="flex items-center gap-2 text-slate-700">
                              <input
                                type="checkbox"
                                checked={editCalciumMed}
                                onChange={(e) => setEditCalciumMed(e.target.checked)}
                                className="h-4 w-4 accent-[#0D9488]"
                              />
                              Calcium Medication Provided
                            </label>
                          </div>
                        </div>
                      </div>

                      <Button type="submit" size="sm" disabled={submitting}>
                        Save Mother History &amp; Medications
                      </Button>
                    </form>
                  </Card>
                </div>
              )}

              {/* TAB 2: MATERNAL BP & DIABETES TESTS + MOTHER VACCINES */}
              {activeTab === "blood_and_mom_vax" && (
                <div className="space-y-4">
                  <Card className="p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#0F2942]">
                          Mother BP, Diabetes &amp; Urine Tests
                        </h3>
                        <p className="text-xs text-slate-500">
                          Tracks Blood Pressure (&ge; 140/90 mmHg), Diabetes (2-hr OGTT &ge; 140 mg/dL), and Urine Test (Albumin &amp; Sugar).
                        </p>
                      </div>
                      <Button size="sm" onClick={() => setBloodTestOpen(true)}>
                        <Plus className="h-4 w-4" />
                        Log BP, Diabetes &amp; Urine Test
                      </Button>
                    </div>

                    {selectedCard.blood_tests.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                        No tests logged yet. Click &ldquo;Log BP, Diabetes &amp; Urine Test&rdquo; to record antenatal screening.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedCard.blood_tests.map((bt) => (
                          <div
                            key={bt.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#0F2942]">
                                {bt.test_date} • Trimester {bt.trimester}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <StatusBadge
                                  tone={
                                    bt.bp_status === "high_bp_risk"
                                      ? "coral"
                                      : bt.bp_status === "elevated" || bt.bp_status === "low_bp"
                                      ? "amber"
                                      : "mint"
                                  }
                                >
                                  BP: {bt.bp_systolic}/{bt.bp_diastolic} mmHg ({bt.bp_status.replace(/_/g, " ")})
                                </StatusBadge>
                                <StatusBadge
                                  tone={bt.diabetes_status === "gestational_diabetes_risk" ? "coral" : "mint"}
                                >
                                  Diabetes: {bt.blood_glucose_mg_dl} mg/dL (
                                  {bt.diabetes_status === "gestational_diabetes_risk" ? "GDM Risk" : "Normal"})
                                </StatusBadge>
                                <StatusBadge
                                  tone={
                                    ["proteinuria_risk", "glycosuria_risk", "abnormal"].includes(bt.urine_test_status)
                                      ? "coral"
                                      : bt.urine_test_status === "trace"
                                      ? "amber"
                                      : "mint"
                                  }
                                >
                                  Urine: Alb {bt.urine_albumin} / Sug {bt.urine_sugar}
                                </StatusBadge>
                              </div>
                            </div>
                            <p className="mt-1.5 text-slate-600">
                              Glucose Test Type: {bt.glucose_test_type.replace(/_/g, " ")}
                            </p>
                            {bt.notes && <p className="mt-1 text-slate-700">{bt.notes}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  {/* Mother Vaccines */}
                  <Card className="p-5">
                    <h3 className="mb-3 text-sm font-bold text-[#0F2942]">
                      Mother Antenatal Vaccinations (Td Schedule)
                    </h3>
                    <div className="space-y-2">
                      {selectedCard.mother_vaccinations.map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0F2942]">{v.vaccine_name}</span>
                              <StatusBadge tone={v.status === "given" ? "mint" : v.status === "overdue" ? "coral" : "amber"}>
                                {v.status.toUpperCase()}
                              </StatusBadge>
                            </div>
                            <p className="mt-0.5 text-slate-500">
                              {v.age_milestone} • Due: {v.due_date || "—"}
                              {v.given_date ? ` • Given: ${v.given_date}` : ""}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            {v.status !== "given" ? (
                              <Button size="sm" onClick={() => handleVaccineToggle(v, "given")}>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Given
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" onClick={() => handleVaccineToggle(v, "due")}>
                                Undo
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 3: CHILD VACCINES (4 CORE ONLY: BCG, OPV, PENTAVALENT, MR) */}
              {activeTab === "child_vaccines" && (
                <Card className="p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F2942]">
                        Child Immunization Schedule (4 Core Vaccines from Birth)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Focused Anganwadi schedule: <strong>BCG</strong>, <strong>OPV</strong>, <strong>Pentavalent</strong>, and <strong>MR</strong>.
                      </p>
                    </div>
                  </div>

                  {!selectedCard.child ? (
                    <EmptyState
                      icon={<Baby className="h-6 w-6" />}
                      title="No Child Linked Yet"
                      description="Once the baby is born, link the child record to track BCG, OPV, Pentavalent, and MR vaccinations."
                      action={
                        <Button size="sm" onClick={() => setLinkChildOpen(true)}>
                          <Link2 className="h-4 w-4" />
                          Link Child After Birth
                        </Button>
                      }
                    />
                  ) : (
                    <>
                      <div className="mb-4 flex flex-wrap gap-1.5">
                        {[
                          { key: "all", label: `All (${selectedCard.child_vaccinations.length})` },
                          { key: "birth", label: "At Birth" },
                          { key: "pending", label: "Due / Overdue" },
                          { key: "given", label: "Given" },
                        ].map((f) => (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => setVaxFilter(f.key as VaccineFilter)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              vaxFilter === f.key
                                ? "border-[#0D9488] bg-[#0D9488] text-white"
                                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2.5">
                        {filteredChildVaccines.map((v) => (
                          <div
                            key={v.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs hover:bg-slate-50/70"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#0F2942]">{v.vaccine_name}</span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {v.age_milestone}
                                </span>
                                <StatusBadge
                                  tone={
                                    v.status === "given"
                                      ? "mint"
                                      : v.status === "overdue"
                                      ? "coral"
                                      : "amber"
                                  }
                                >
                                  {v.status.toUpperCase()}
                                </StatusBadge>
                              </div>
                              <p className="mt-1 text-slate-600">
                                Protects against: {v.protects_against} • Due: {v.due_date || "—"}
                                {v.given_date ? ` • Given: ${v.given_date}` : ""}
                              </p>
                            </div>
                            <div className="flex gap-1.5">
                              {v.status !== "given" ? (
                                <Button size="sm" onClick={() => handleVaccineToggle(v, "given")}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Mark Given
                                </Button>
                              ) : (
                                <Button size="sm" variant="outline" onClick={() => handleVaccineToggle(v, "due")}>
                                  Undo
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </Card>
              )}

              {/* TAB 4: CHILD NUTRITION & GROWTH */}
              {activeTab === "child_nutrition" && (
                <div className="space-y-4">
                  <Card className="p-5">
                    <h3 className="mb-3 text-sm font-bold text-[#0F2942]">
                      Child Nutrition &amp; IYCF Milestones (MCP Card)
                    </h3>
                    <form onSubmit={handleSaveNutrition} className="space-y-4 text-xs">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-3">
                          <input
                            type="checkbox"
                            checked={bf1Hr}
                            onChange={(e) => setBf1Hr(e.target.checked)}
                            className="h-4 w-4 accent-[#0D9488]"
                          />
                          <span className="font-semibold text-[#0F2942]">
                            Breastfed within 1 hour of birth
                          </span>
                        </label>
                        <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-3">
                          <input
                            type="checkbox"
                            checked={compFeeding}
                            onChange={(e) => setCompFeeding(e.target.checked)}
                            className="h-4 w-4 accent-[#0D9488]"
                          />
                          <span className="font-semibold text-[#0F2942]">
                            Complementary feeding started (6+ months)
                          </span>
                        </label>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Exclusive Breastfeeding (months)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={24}
                            value={exBfMonths}
                            onChange={(e) => setExBfMonths(e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Vitamin A Doses Given (9m–5y, max 9)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={9}
                            value={vitADoses}
                            onChange={(e) => setVitADoses(e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ifaSyrup}
                          onChange={(e) => setIfaSyrup(e.target.checked)}
                          className="h-4 w-4 accent-[#0D9488]"
                        />
                        <span className="font-semibold text-[#0F2942]">
                          Bi-weekly Iron-Folic Acid (IFA) Syrup Supplementation Active
                        </span>
                      </label>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600">
                          Nutrition &amp; Feeding Notes
                        </label>
                        <textarea
                          rows={2}
                          value={nutNotes}
                          onChange={(e) => setNutNotes(e.target.value)}
                          placeholder="e.g., Take-Home Ration (THR), dietary diversity, counselling points..."
                          className="w-full rounded-lg border border-slate-200 p-2.5"
                        />
                      </div>
                      <Button type="submit" size="sm" disabled={submitting}>
                        Save Nutrition Tracking
                      </Button>
                    </form>
                  </Card>

                  {selectedCard.child && (
                    <Card className="p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0F2942]">
                          Linked Growth &amp; Dietary Intelligence ({selectedCard.child.full_name})
                        </h3>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/app/growth?childId=${selectedCard.child!.id}`)}
                          >
                            <Activity className="h-3.5 w-3.5 text-[#0D9488]" />
                            Record Growth
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/app/nutrition?childId=${selectedCard.child!.id}`)}
                          >
                            <BookHeart className="h-3.5 w-3.5 text-[#0284C7]" />
                            Nutrition Check
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => navigate(`/app/children/${selectedCard.child!.id}`)}
                          >
                            Open Full Child Profile
                          </Button>
                        </div>
                      </div>
                      <div className="grid gap-3 text-xs sm:grid-cols-3">
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-slate-500">Growth Status</p>
                          <p className="mt-1 font-bold uppercase text-[#0F2942]">
                            {selectedCard.child.latest_growth_status.replace(/_/g, " ")}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            WAZ: {selectedCard.child.latest_waz ?? "—"} | HAZ: {selectedCard.child.latest_haz ?? "—"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-slate-500">Nutrition Risk</p>
                          <p className="mt-1 font-bold uppercase text-[#0F2942]">
                            {selectedCard.child.latest_nutrition_risk}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Diet: {selectedCard.child.dietary_preference.replace(/_/g, " ")}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 p-3">
                          <p className="text-slate-500">Age</p>
                          <p className="mt-1 font-bold text-[#0F2942]">
                            {selectedCard.child.age_months} months
                          </p>
                          <p className="text-[11px] text-slate-500">DOB: {selectedCard.child.date_of_birth}</p>
                        </div>
                      </div>
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal: Register Mother / Create MCP Card */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Mother & Create MCP Card"
        subtitle="Enter early pregnancy details, miscarriages, previous children, and Iron/Calcium needs."
      >
        <form onSubmit={handleCreateCard} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Mother Full Name *</label>
              <input
                required
                value={newMotherName}
                onChange={(e) => setNewMotherName(e.target.value)}
                placeholder="e.g., Sunita Mohanty"
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Phone *</label>
              <input
                required
                value={newMotherPhone}
                onChange={(e) => setNewMotherPhone(e.target.value)}
                placeholder="+91-9437..."
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Age (Years)</label>
              <input
                type="number"
                min={15}
                max={55}
                value={newMotherAge}
                onChange={(e) => setNewMotherAge(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Blood Group</label>
              <select
                value={newBloodGroup}
                onChange={(e) => setNewBloodGroup(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Start of Pregnancy (LMP Date) *</label>
              <input
                type="date"
                required
                value={newLmpDate}
                onChange={(e) => setNewLmpDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
              <p className="mt-0.5 text-[10px] text-[#0D9488]">
                Auto EDD: {newLmpDate ? addDaysIso(newLmpDate, 280) : "—"}
              </p>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Anganwadi Centre *</label>
              <select
                required
                value={newCentreId}
                onChange={(e) => setNewCentreId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                {centres.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name} ({ct.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Height (cm)</label>
              <input
                type="number"
                step="0.1"
                value={newHeightCm}
                onChange={(e) => setNewHeightCm(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Pre-Pregnancy Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={newWeightKg}
                onChange={(e) => setNewWeightKg(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Gravida (Total Pregnancies)</label>
              <input
                type="number"
                min={1}
                value={newGravida}
                onChange={(e) => setNewGravida(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Number of Miscarriages</label>
              <input
                type="number"
                min={0}
                value={newMiscarriages}
                onChange={(e) => setNewMiscarriages(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Number of Previous Children (Select 0, 1, 2, 3...)
            </label>
            <select
              value={newPrevCount}
              onChange={(e) => {
                const c = Number(e.target.value);
                setNewPrevCount(c);
                setNewPrevChildren((prev) => resizePreviousChildren(prev, c));
              }}
              className="h-9 w-full rounded-lg border border-slate-200 px-2"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "0 (None)" : `${n} Previous ${n === 1 ? "Child" : "Children"}`}
                </option>
              ))}
            </select>
          </div>

          {newPrevCount > 0 && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <p className="font-semibold text-[#0F2942]">Enter All Previous Children ({newPrevCount})</p>
              {newPrevChildren.map((ch, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-3">
                  <input
                    value={ch.name}
                    placeholder={`Child ${idx + 1} Name`}
                    onChange={(e) => {
                      const next = [...newPrevChildren];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setNewPrevChildren(next);
                    }}
                    className="h-8 rounded border border-slate-200 bg-white px-2"
                  />
                  <input
                    value={ch.age_or_dob}
                    placeholder="Age / DOB"
                    onChange={(e) => {
                      const next = [...newPrevChildren];
                      next[idx] = { ...next[idx], age_or_dob: e.target.value };
                      setNewPrevChildren(next);
                    }}
                    className="h-8 rounded border border-slate-200 bg-white px-2"
                  />
                  <select
                    value={ch.gender}
                    onChange={(e) => {
                      const next = [...newPrevChildren];
                      next[idx] = { ...next[idx], gender: e.target.value as "male" | "female" };
                      setNewPrevChildren(next);
                    }}
                    className="h-8 rounded border border-slate-200 bg-white px-2"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-2 rounded-lg border border-teal-200 bg-teal-50/40 p-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-2 font-semibold text-[#0F2942]">
              <input
                type="checkbox"
                checked={newHasLowHb}
                onChange={(e) => setNewHasLowHb(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              Low Hemoglobin (Provide Iron Meds)
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#0F2942]">
              <input
                type="checkbox"
                checked={newHasBoneProblem}
                onChange={(e) => setNewHasBoneProblem(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              Bone Problem (Provide Calcium Meds)
            </label>
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Link Existing Child (Optional — leave blank if still pregnant)
            </label>
            <select
              value={newLinkedChildId}
              onChange={(e) => setNewLinkedChildId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-2"
            >
              <option value="">None yet (Expecting / Early Pregnancy)</option>
              {unlinkedChildren.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.full_name} ({ch.child_uid}, DOB: {ch.date_of_birth})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Medical / High-Risk Pregnancy Notes</label>
            <textarea
              rows={2}
              value={newHighRiskNotes}
              onChange={(e) => setNewHighRiskNotes(e.target.value)}
              placeholder="e.g., First ANC visit completed, blood pressure normal..."
              className="w-full rounded-lg border border-slate-200 p-2.5"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              Create MCP Card
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Log Maternal BP, Diabetes & Urine Test */}
      <Modal
        open={bloodTestOpen}
        onClose={() => setBloodTestOpen(false)}
        title="Log Mother BP, Diabetes & Urine Test"
        subtitle="Screens for antenatal hypertension (BP >= 140/90), gestational diabetes (2hr OGTT >= 140), and urine albumin/sugar."
      >
        <form onSubmit={handleAddBloodTest} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Test Date</label>
              <input
                type="date"
                required
                value={btDate}
                onChange={(e) => setBtDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Trimester</label>
              <select
                value={btTrimester}
                onChange={(e) => setBtTrimester(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                <option value="1">1st Trimester</option>
                <option value="2">2nd Trimester</option>
                <option value="3">3rd Trimester</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">BP Systolic (mmHg) *</label>
              <input
                type="number"
                required
                min={60}
                max={250}
                value={btBpSys}
                onChange={(e) => setBtBpSys(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">BP Diastolic (mmHg) *</label>
              <input
                type="number"
                required
                min={40}
                max={160}
                value={btBpDia}
                onChange={(e) => setBtBpDia(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Diabetes Glucose Test Type</label>
              <select
                value={btGluType}
                onChange={(e) => setBtGluType(e.target.value as "2hr_ogtt_75g" | "fasting" | "random")}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                <option value="2hr_ogtt_75g">2-hr 75g OGTT (DIPSI)</option>
                <option value="fasting">Fasting Blood Glucose</option>
                <option value="random">Random Blood Glucose</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Blood Glucose (mg/dL) *</label>
              <input
                type="number"
                step="1"
                required
                value={btGlucose}
                onChange={(e) => setBtGlucose(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Urine Albumin (Protein)</label>
              <select
                value={btUrineAlbumin}
                onChange={(e) => setBtUrineAlbumin(e.target.value as MaternalBloodTest["urine_albumin"])}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                <option value="negative">Negative (Normal)</option>
                <option value="trace">Trace</option>
                <option value="1+">1+ (Mild Proteinuria)</option>
                <option value="2+">2+ (Moderate Proteinuria)</option>
                <option value="3+">3+ (High Proteinuria)</option>
                <option value="4+">4+ (Severe Proteinuria)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Urine Sugar (Glucose)</label>
              <select
                value={btUrineSugar}
                onChange={(e) => setBtUrineSugar(e.target.value as MaternalBloodTest["urine_sugar"])}
                className="h-9 w-full rounded-lg border border-slate-200 px-2"
              >
                <option value="negative">Negative (Normal)</option>
                <option value="trace">Trace</option>
                <option value="1+">1+</option>
                <option value="2+">2+</option>
                <option value="3+">3+</option>
              </select>
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
            <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
            Screening threshold: BP &ge; 140/90 mmHg or Urine Albumin &ge; 1+ flags preeclampsia risk; 2-hr OGTT &ge; 140 mg/dL or Urine Sugar &ge; 1+ flags diabetes risk.
          </div>
          <div>
            <label className="mb-1 block font-semibold">Clinical Notes</label>
            <textarea
              rows={2}
              value={btNotes}
              onChange={(e) => setBtNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2.5"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setBloodTestOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              Save Checkup Test
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Link Child After Birth */}
      <Modal
        open={linkChildOpen}
        onClose={() => setLinkChildOpen(false)}
        title="Link Child to MCP Card"
        subtitle="Automatically generates BCG, OPV, Pentavalent & MR vaccinations starting at birth."
      >
        <form onSubmit={handleLinkChild} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Select Registered Child *</label>
            <select
              required
              value={linkChildId}
              onChange={(e) => setLinkChildId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-2"
            >
              <option value="">Choose a child...</option>
              {unlinkedChildren.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.full_name} ({ch.child_uid}, DOB: {ch.date_of_birth})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setLinkChildOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              Link Child &amp; Generate Vaccines
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
