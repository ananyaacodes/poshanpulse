import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Baby,
  BookHeart,
  CalendarCheck,
  CheckCircle2,
  Droplets,
  Edit3,
  Eye,
  FileImage,
  HeartPulse,
  Lock,
  Plus,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Trash2,
  Upload,
} from "lucide-react";
import { Button, Card, Modal, Skeleton, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useToast } from "@/context/ToastContext";
import { apiRequest, getStoredToken } from "@/services/api";
import { MCPCardPayload, MCPDocumentItem, MCPVaccinationItem } from "@/types";

interface DigitalMCPCardProps {
  childId: number;
  onNavigateTab?: (tab: "growth" | "nutrition" | "anemia") => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

/** Fetches a protected MCP document image using the Bearer JWT token */
function SecureMCPImage({ doc, className }: { doc: MCPDocumentItem; className?: string }) {
  const [src, setSrc] = useState<string | null>(doc.data_url || null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (doc.data_url) {
      setSrc(doc.data_url);
      return;
    }
    let objectUrl: string | null = null;
    let active = true;
    const token = getStoredToken();
    const url = doc.file_url.startsWith("/api")
      ? `${API_BASE}${doc.file_url.replace(/^\/api/, "")}`
      : doc.file_url;

    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load image");
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.data_url, doc.file_url]);

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-xs text-slate-500">
        <FileImage className="mb-1 h-5 w-5 text-slate-400" />
        Preview unavailable
      </div>
    );
  }
  if (!src) {
    return <Skeleton className="h-full w-full" />;
  }
  return <img src={src} alt={doc.caption || doc.original_filename} className={className} />;
}

export function DigitalMCPCard({ childId, onNavigateTab }: DigitalMCPCardProps) {
  const { addToast } = useToast();
  const [mcp, setMcp] = useState<MCPCardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [form, setForm] = useState({
    mcp_card_number: "",
    mother_name: "",
    mother_age_years: "",
    mother_blood_group: "",
    mother_phone: "",
    antenatal_visits_count: "4",
    tt_immunization_status: "TT-1 & TT-2 Completed",
    maternal_hb_g_dl: "",
    ifa_tablets_received: "100",
    maternal_risk_notes: "",
    birth_weight_kg: "",
    birth_length_cm: "",
    gestational_age_weeks: "39",
    delivery_type: "normal" as "normal" | "cesarean" | "assisted",
    place_of_birth: "",
    cry_at_birth: "immediate" as "immediate" | "delayed" | "resuscitation_needed",
    early_breastfeeding_initiated: true,
    counselling_notes: "",
  });

  const [vaccOpen, setVaccOpen] = useState(false);
  const [savingVacc, setSavingVacc] = useState(false);
  const [vaccForm, setVaccForm] = useState({
    vaccine_name: "",
    dose_label: "",
    due_date: "",
    administered_date: new Date().toISOString().slice(0, 10),
    status: "completed" as "completed" | "due" | "missed",
    batch_number: "",
    notes: "",
  });

  const [checkupOpen, setCheckupOpen] = useState(false);
  const [savingCheckup, setSavingCheckup] = useState(false);
  const [checkupForm, setCheckupForm] = useState({
    checkup_date: new Date().toISOString().slice(0, 10),
    visit_type: "routine_awc" as "postnatal" | "routine_awc" | "rbsk_screening" | "phc_referral",
    temperature_c: "36.7",
    findings: "",
    counselling_given: "",
    vitamin_a_given: false,
    deworming_given: false,
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docCaption, setDocCaption] = useState("Front / Immunization Page of MCP Card");
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<MCPDocumentItem | null>(null);

  const loadMcp = useCallback(() => {
    setLoading(true);
    apiRequest<MCPCardPayload>(`/mcp/children/${childId}`)
      .then((res) => {
        setMcp(res);
      })
      .catch((err) => {
        addToast("MCP Card Unavailable", err instanceof Error ? err.message : "Failed to load MCP card.", "error");
      })
      .finally(() => setLoading(false));
  }, [childId, addToast]);

  useEffect(() => {
    loadMcp();
  }, [loadMcp]);

  const openEditModal = () => {
    if (!mcp) return;
    setForm({
      mcp_card_number: mcp.mcp_card_number,
      mother_name: mcp.mother_name,
      mother_age_years: mcp.mother_age_years ? String(mcp.mother_age_years) : "",
      mother_blood_group: mcp.mother_blood_group,
      mother_phone: mcp.mother_phone,
      antenatal_visits_count: String(mcp.antenatal_visits_count),
      tt_immunization_status: mcp.tt_immunization_status,
      maternal_hb_g_dl: mcp.maternal_hb_g_dl ? String(mcp.maternal_hb_g_dl) : "",
      ifa_tablets_received: String(mcp.ifa_tablets_received),
      maternal_risk_notes: mcp.maternal_risk_notes,
      birth_weight_kg: mcp.birth_weight_kg ? String(mcp.birth_weight_kg) : "",
      birth_length_cm: mcp.birth_length_cm ? String(mcp.birth_length_cm) : "",
      gestational_age_weeks: mcp.gestational_age_weeks ? String(mcp.gestational_age_weeks) : "",
      delivery_type: mcp.delivery_type,
      place_of_birth: mcp.place_of_birth,
      cry_at_birth: mcp.cry_at_birth,
      early_breastfeeding_initiated: mcp.early_breastfeeding_initiated,
      counselling_notes: mcp.counselling_notes,
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.mother_name.trim().length < 2) {
      addToast("Validation Error", "Mother's name must be at least 2 characters.", "error");
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}`, {
        method: "PUT",
        body: JSON.stringify({
          mcp_card_number: form.mcp_card_number.trim() || undefined,
          mother_name: form.mother_name.trim(),
          mother_age_years: form.mother_age_years ? Number(form.mother_age_years) : null,
          mother_blood_group: form.mother_blood_group.trim(),
          mother_phone: form.mother_phone.trim(),
          antenatal_visits_count: Number(form.antenatal_visits_count || 0),
          tt_immunization_status: form.tt_immunization_status.trim(),
          maternal_hb_g_dl: form.maternal_hb_g_dl ? Number(form.maternal_hb_g_dl) : null,
          ifa_tablets_received: Number(form.ifa_tablets_received || 0),
          maternal_risk_notes: form.maternal_risk_notes.trim(),
          birth_weight_kg: form.birth_weight_kg ? Number(form.birth_weight_kg) : null,
          birth_length_cm: form.birth_length_cm ? Number(form.birth_length_cm) : null,
          gestational_age_weeks: form.gestational_age_weeks ? Number(form.gestational_age_weeks) : null,
          delivery_type: form.delivery_type,
          place_of_birth: form.place_of_birth.trim(),
          cry_at_birth: form.cry_at_birth,
          early_breastfeeding_initiated: form.early_breastfeeding_initiated,
          counselling_notes: form.counselling_notes.trim(),
        }),
      });
      setMcp(updated);
      setEditOpen(false);
      addToast("MCP Card Updated", "Maternal, birth & counselling details saved.", "success");
    } catch (err) {
      addToast("Save Failed", err instanceof Error ? err.message : "Could not update MCP card.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddVaccination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaccForm.vaccine_name.trim().length < 2) {
      addToast("Validation Error", "Enter a valid vaccine name.", "error");
      return;
    }
    setSavingVacc(true);
    try {
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}/vaccinations`, {
        method: "POST",
        body: JSON.stringify({
          vaccine_name: vaccForm.vaccine_name.trim(),
          dose_label: vaccForm.dose_label.trim(),
          due_date: vaccForm.due_date || null,
          administered_date: vaccForm.status === "completed" ? vaccForm.administered_date || null : null,
          status: vaccForm.status,
          batch_number: vaccForm.batch_number.trim(),
          notes: vaccForm.notes.trim(),
        }),
      });
      setMcp(updated);
      setVaccOpen(false);
      setVaccForm({
        vaccine_name: "",
        dose_label: "",
        due_date: "",
        administered_date: new Date().toISOString().slice(0, 10),
        status: "completed",
        batch_number: "",
        notes: "",
      });
      addToast("Vaccination Recorded", "Immunization schedule updated on MCP Card.", "success");
    } catch (err) {
      addToast("Save Failed", err instanceof Error ? err.message : "Could not add vaccine.", "error");
    } finally {
      setSavingVacc(false);
    }
  };

  const markVaccineCompleted = async (v: MCPVaccinationItem) => {
    try {
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}/vaccinations/${v.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: "completed",
          administered_date: new Date().toISOString().slice(0, 10),
        }),
      });
      setMcp(updated);
      addToast("Dose Completed", `${v.vaccine_name} marked completed.`, "success");
    } catch (err) {
      addToast("Update Failed", err instanceof Error ? err.message : "Could not update vaccine.", "error");
    }
  };

  const handleAddCheckup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkupForm.findings.trim().length < 3) {
      addToast("Validation Error", "Enter clinical/AWC check-up findings.", "error");
      return;
    }
    setSavingCheckup(true);
    try {
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}/checkups`, {
        method: "POST",
        body: JSON.stringify({
          checkup_date: checkupForm.checkup_date,
          visit_type: checkupForm.visit_type,
          temperature_c: checkupForm.temperature_c ? Number(checkupForm.temperature_c) : null,
          findings: checkupForm.findings.trim(),
          counselling_given: checkupForm.counselling_given.trim(),
          vitamin_a_given: checkupForm.vitamin_a_given,
          deworming_given: checkupForm.deworming_given,
        }),
      });
      setMcp(updated);
      setCheckupOpen(false);
      setCheckupForm({
        checkup_date: new Date().toISOString().slice(0, 10),
        visit_type: "routine_awc",
        temperature_c: "36.7",
        findings: "",
        counselling_given: "",
        vitamin_a_given: false,
        deworming_given: false,
      });
      addToast("Check-up Recorded", "Health check-up & counselling added to MCP Card.", "success");
    } catch (err) {
      addToast("Save Failed", err instanceof Error ? err.message : "Could not add check-up.", "error");
    } finally {
      setSavingCheckup(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validTypes = ["image/jpeg", "image/jpg", "image/png"];
    const ext = file.name.toLowerCase().split(".").pop() || "";
    if (!validTypes.includes(file.type.toLowerCase()) && !["jpg", "jpeg", "png"].includes(ext)) {
      addToast("Invalid File Type", "Only JPG, JPEG, and PNG images are allowed.", "error");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      addToast("File Too Large", "Maximum allowed MCP image size is 5 MB.", "error");
      e.target.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      addToast("No File Selected", "Choose a JPG, JPEG, or PNG MCP card photo first.", "error");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("caption", docCaption.trim() || "Uploaded MCP Card Image");
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}/documents`, {
        method: "POST",
        body: fd,
      });
      setMcp(updated);
      setSelectedFile(null);
      addToast("Document Uploaded", "MCP card image stored securely.", "success");
    } catch (err) {
      addToast("Upload Failed", err instanceof Error ? err.message : "Could not upload image.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: number) => {
    try {
      const updated = await apiRequest<MCPCardPayload>(`/mcp/children/${childId}/documents/${docId}`, {
        method: "DELETE",
      });
      setMcp(updated);
      addToast("Document Removed", "Uploaded MCP card image deleted.", "info");
    } catch (err) {
      addToast("Delete Failed", err instanceof Error ? err.message : "Could not delete image.", "error");
    }
  };

  if (loading) {
    return <Skeleton className="h-96" />;
  }
  if (!mcp) {
    return null;
  }

  const completedVaccCount = mcp.vaccinations.filter((v) => v.status === "completed").length;

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-2 border-[#0D9488]/30">
        <div className="bg-gradient-to-r from-[#0F2942] via-[#133B5C] to-[#0D9488] px-5 py-4 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-amber-300/30 bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  Mother &amp; Child Protection (MCP) Card
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-teal-100">
                  <Lock className="h-3 w-3" /> Private &amp; Role-Scoped
                </span>
              </div>
              <h2 className="mt-2 text-lg font-extrabold tracking-tight">
                {mcp.child_name} • <span className="font-mono text-teal-200">{mcp.mcp_card_number}</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-200">
                Child UID: <span className="font-mono font-semibold">{mcp.child_uid}</span> | DOB: {mcp.date_of_birth} |{" "}
                {mcp.gender.toUpperCase()} | Centre: {mcp.centre_name} ({mcp.centre_code})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={openEditModal}
                className="bg-white text-[#0F2942] hover:bg-slate-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Manual Entry / Edit Card
              </Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-[11px] text-teal-100">
            <span>
              Location: {mcp.village}, {mcp.district} • Demo Mock Data Only
            </span>
            <span>Last Updated: {new Date(mcp.updated_at).toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-amber-700" />
                <h3 className="text-sm font-bold text-[#0F2942]">1. Maternal &amp; Antenatal Details</h3>
              </div>
              <StatusBadge tone="amber">Maternal Record</StatusBadge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Mother&apos;s Name</dt>
                <dd className="font-semibold text-[#0F2942]">{mcp.mother_name || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Age / Blood Group</dt>
                <dd className="font-semibold text-[#0F2942]">
                  {mcp.mother_age_years ? `${mcp.mother_age_years} yrs` : "—"} • {mcp.mother_blood_group || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">ANC Visits</dt>
                <dd className="font-semibold text-[#0F2942]">{mcp.antenatal_visits_count} visits</dd>
              </div>
              <div>
                <dt className="text-slate-500">TT Immunization</dt>
                <dd className="font-semibold text-[#0F2942]">{mcp.tt_immunization_status || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Maternal Hb / IFA Tablets</dt>
                <dd className="font-semibold text-[#0F2942]">
                  {mcp.maternal_hb_g_dl ? `${mcp.maternal_hb_g_dl} g/dL` : "—"} • {mcp.ifa_tablets_received} IFA tabs
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Contact (Demo)</dt>
                <dd className="font-semibold text-[#0F2942]">{mcp.mother_phone || "—"}</dd>
              </div>
            </dl>
            {mcp.maternal_risk_notes && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-slate-700">
                <span className="font-semibold text-[#0F2942]">Maternal Note: </span>
                {mcp.maternal_risk_notes}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-teal-200/80 bg-teal-50/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Baby className="h-4 w-4 text-[#0D9488]" />
                <h3 className="text-sm font-bold text-[#0F2942]">2. Birth &amp; Neonatal Information</h3>
              </div>
              <StatusBadge tone="teal">Birth Record</StatusBadge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Birth Weight</dt>
                <dd className="font-semibold text-[#0F2942]">
                  {mcp.birth_weight_kg ? `${mcp.birth_weight_kg} kg` : "—"}
                  {mcp.birth_weight_kg && mcp.birth_weight_kg < 2.5 && (
                    <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      LBW
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Birth Length / Gestation</dt>
                <dd className="font-semibold text-[#0F2942]">
                  {mcp.birth_length_cm ? `${mcp.birth_length_cm} cm` : "—"} •{" "}
                  {mcp.gestational_age_weeks ? `${mcp.gestational_age_weeks} wks` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Delivery Type</dt>
                <dd className="font-semibold capitalize text-[#0F2942]">{mcp.delivery_type}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Place of Birth</dt>
                <dd className="font-semibold text-[#0F2942]">{mcp.place_of_birth || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Cry at Birth</dt>
                <dd className="font-semibold capitalize text-[#0F2942]">{mcp.cry_at_birth.replace(/_/g, " ")}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Breastfeeding (&lt;1 hr)</dt>
                <dd className="font-semibold text-[#0F2942]">
                  {mcp.early_breastfeeding_initiated ? "Yes — Initiated" : "Delayed / Assisted"}
                </dd>
              </div>
            </dl>
            {mcp.counselling_notes && (
              <p className="mt-3 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs text-slate-700">
                <span className="font-semibold text-[#0F2942]">Nutrition &amp; Counselling: </span>
                {mcp.counselling_notes}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F2942]">
              3. Connected Child Health Monitoring (Live Linked Records)
            </h3>
            <p className="text-xs text-slate-500">
              Synchronized directly with Child UID <span className="font-mono">{mcp.child_uid}</span> across growth,
              nutrition, and hemoglobin modules.
            </p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F2942]">
                <Activity className="h-4 w-4 text-[#0D9488]" /> Growth Monitoring
              </span>
              <StatusBadge tone={statusToTone(mcp.connected_summary.latest_growth_status)}>
                {mcp.connected_summary.latest_growth_status.replace(/_/g, " ")}
              </StatusBadge>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Wt: <b>{mcp.connected_summary.latest_weight_kg ?? "—"} kg</b> | Ht:{" "}
              <b>{mcp.connected_summary.latest_height_cm ?? "—"} cm</b> | WAZ:{" "}
              <b>{mcp.connected_summary.latest_waz ?? "—"}</b>
            </p>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("growth")}
                className="mt-2 text-xs font-semibold text-[#0D9488] hover:underline"
              >
                Open Growth Charts →
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F2942]">
                <BookHeart className="h-4 w-4 text-[#0284C7]" /> Nutrition Status
              </span>
              <StatusBadge tone={statusToTone(mcp.connected_summary.latest_nutrition_risk)}>
                {mcp.connected_summary.latest_nutrition_risk} risk
              </StatusBadge>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Counselling &amp; dietary diversity linked to WHO IYCF &amp; ICMR-NIN rules.
            </p>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("nutrition")}
                className="mt-2 text-xs font-semibold text-[#0284C7] hover:underline"
              >
                Open Nutrition History →
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F2942]">
                <Droplets className="h-4 w-4 text-[#E11D48]" /> Blood Test / Anemia
              </span>
              <StatusBadge tone={statusToTone(mcp.connected_summary.latest_anemia_status)}>
                {mcp.connected_summary.latest_anemia_status.replace(/_/g, " ")}
              </StatusBadge>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Latest Hb: <b>{mcp.connected_summary.latest_hb_g_dl ?? "—"} g/dL</b> (WHO 2024 cutoffs)
            </p>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("anemia")}
                className="mt-2 text-xs font-semibold text-[#E11D48] hover:underline"
              >
                Open Blood Test Records →
              </button>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Syringe className="h-4 w-4 text-[#0D9488]" />
            <div>
              <h3 className="text-sm font-bold text-[#0F2942]">
                4. Immunization / Vaccination History ({completedVaccCount}/{mcp.vaccinations.length} Completed)
              </h3>
              <p className="text-xs text-slate-500">
                Tracks Universal Immunization Programme (UIP) doses, due dates, and batch details.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setVaccOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Vaccine
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Vaccine</th>
                <th className="px-3 py-2.5">Schedule Age</th>
                <th className="px-3 py-2.5">Due Date</th>
                <th className="px-3 py-2.5">Given Date</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Recorded By</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mcp.vaccinations.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-semibold text-[#0F2942]">{v.vaccine_name}</td>
                  <td className="px-3 py-2.5 text-slate-600">{v.dose_label || "—"}</td>
                  <td className="px-3 py-2.5 text-slate-600">{v.due_date || "—"}</td>
                  <td className="px-3 py-2.5 text-slate-600">{v.administered_date || "—"}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge
                      tone={v.status === "completed" ? "mint" : v.status === "missed" ? "coral" : "amber"}
                    >
                      {v.status}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{v.administered_by || "—"}</td>
                  <td className="px-3 py-2.5 text-right">
                    {v.status !== "completed" ? (
                      <Button size="sm" variant="secondary" onClick={() => markVaccineCompleted(v)}>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Done
                      </Button>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700">Verified</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-[#0D9488]" />
              <h3 className="text-sm font-bold text-[#0F2942]">5. Health Check-ups &amp; Counselling</h3>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setCheckupOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Check-up
            </Button>
          </div>
          {mcp.checkups.length === 0 ? (
            <p className="text-xs text-slate-500">No health check-up records added yet.</p>
          ) : (
            <div className="space-y-3">
              {mcp.checkups.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0F2942]">
                      {c.checkup_date} • {c.visit_type.replace(/_/g, " ").toUpperCase()}
                    </span>
                    <div className="flex gap-1.5">
                      {c.vitamin_a_given && <StatusBadge tone="mint">Vitamin A</StatusBadge>}
                      {c.deworming_given && <StatusBadge tone="sky">Dewormed</StatusBadge>}
                    </div>
                  </div>
                  <p className="mt-1.5 text-slate-700">{c.findings}</p>
                  {c.counselling_given && (
                    <p className="mt-1 text-slate-600">
                      <span className="font-semibold">Counselling:</span> {c.counselling_given}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-slate-400">Recorded by {c.recorded_by_name}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileImage className="h-4 w-4 text-[#0D9488]" />
              <h3 className="text-sm font-bold text-[#0F2942]">6. Physical MCP Card Upload &amp; Preview</h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" /> JPG / JPEG / PNG (Max 5MB)
            </span>
          </div>

          <form onSubmit={handleUploadDocument} className="rounded-xl border border-dashed border-teal-300 bg-teal-50/30 p-3.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#0F2942]">
                  Select MCP Card Image
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#0D9488] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0F766E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#0F2942]">Document Caption</label>
                <input
                  type="text"
                  value={docCaption}
                  onChange={(e) => setDocCaption(e.target.value)}
                  placeholder="e.g. Immunization page"
                  className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                {selectedFile
                  ? `Ready: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                  : "If image extraction is unavailable, use 'Manual Entry / Edit Card' above."}
              </span>
              <Button type="submit" size="sm" disabled={uploading || !selectedFile}>
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload MCP Image"}
              </Button>
            </div>
          </form>

          <div className="mt-4">
            {mcp.documents.length === 0 ? (
              <p className="text-xs text-slate-500">
                No MCP card images uploaded yet. Upload a JPG or PNG photo to preview it securely here.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {mcp.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="h-32 w-full overflow-hidden bg-slate-100">
                      <SecureMCPImage doc={doc} className="h-full w-full object-cover" />
                    </div>
                    <div className="p-2.5 text-xs">
                      <p className="truncate font-semibold text-[#0F2942]">{doc.caption}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {doc.original_filename} • {(doc.file_size_bytes / 1024).toFixed(1)} KB
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D9488] hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Manual Entry / Update Digital MCP Card"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">MCP Card Number *</label>
              <input
                type="text"
                required
                value={form.mcp_card_number}
                onChange={(e) => setForm({ ...form, mcp_card_number: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Mother&apos;s Name *</label>
              <input
                type="text"
                required
                value={form.mother_name}
                onChange={(e) => setForm({ ...form, mother_name: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Mother&apos;s Blood Group</label>
              <input
                type="text"
                value={form.mother_blood_group}
                onChange={(e) => setForm({ ...form, mother_blood_group: e.target.value })}
                placeholder="e.g. O+"
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Mother&apos;s Age (yrs)</label>
              <input
                type="number"
                min={15}
                max={55}
                value={form.mother_age_years}
                onChange={(e) => setForm({ ...form, mother_age_years: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">ANC Visits</label>
              <input
                type="number"
                min={0}
                max={20}
                value={form.antenatal_visits_count}
                onChange={(e) => setForm({ ...form, antenatal_visits_count: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Maternal Hb (g/dL)</label>
              <input
                type="number"
                step="0.1"
                min={3}
                max={20}
                value={form.maternal_hb_g_dl}
                onChange={(e) => setForm({ ...form, maternal_hb_g_dl: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Birth Weight (kg)</label>
              <input
                type="number"
                step="0.01"
                min={0.5}
                max={6.5}
                value={form.birth_weight_kg}
                onChange={(e) => setForm({ ...form, birth_weight_kg: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Birth Length (cm)</label>
              <input
                type="number"
                step="0.1"
                min={25}
                max={65}
                value={form.birth_length_cm}
                onChange={(e) => setForm({ ...form, birth_length_cm: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Delivery Type</label>
              <select
                value={form.delivery_type}
                onChange={(e) =>
                  setForm({ ...form, delivery_type: e.target.value as "normal" | "cesarean" | "assisted" })
                }
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              >
                <option value="normal">Normal</option>
                <option value="cesarean">Cesarean</option>
                <option value="assisted">Assisted</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Place of Birth</label>
              <input
                type="text"
                value={form.place_of_birth}
                onChange={(e) => setForm({ ...form, place_of_birth: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-semibold text-[#0F2942]">
                <input
                  type="checkbox"
                  checked={form.early_breastfeeding_initiated}
                  onChange={(e) => setForm({ ...form, early_breastfeeding_initiated: e.target.checked })}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                Early Breastfeeding Initiated (&lt; 1 hour)
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-[#0F2942]">Maternal Risk Notes</label>
            <textarea
              rows={2}
              value={form.maternal_risk_notes}
              onChange={(e) => setForm({ ...form, maternal_risk_notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0F2942]">Nutrition &amp; Counselling Notes</label>
            <textarea
              rows={2}
              value={form.counselling_notes}
              onChange={(e) => setForm({ ...form, counselling_notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEdit}>
              {savingEdit ? "Saving..." : "Save MCP Card"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={vaccOpen} onClose={() => setVaccOpen(false)} title="Add Immunization Record">
        <form onSubmit={handleAddVaccination} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Vaccine Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. DPT Booster-2"
                value={vaccForm.vaccine_name}
                onChange={(e) => setVaccForm({ ...vaccForm, vaccine_name: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Schedule Label</label>
              <input
                type="text"
                placeholder="e.g. 5–6 Years"
                value={vaccForm.dose_label}
                onChange={(e) => setVaccForm({ ...vaccForm, dose_label: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Status</label>
              <select
                value={vaccForm.status}
                onChange={(e) =>
                  setVaccForm({ ...vaccForm, status: e.target.value as "completed" | "due" | "missed" })
                }
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              >
                <option value="completed">Completed</option>
                <option value="due">Due</option>
                <option value="missed">Missed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Administered Date</label>
              <input
                type="date"
                value={vaccForm.administered_date}
                onChange={(e) => setVaccForm({ ...vaccForm, administered_date: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setVaccOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingVacc}>
              <CalendarCheck className="h-3.5 w-3.5" />
              {savingVacc ? "Saving..." : "Save Vaccine"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={checkupOpen} onClose={() => setCheckupOpen(false)} title="Add Health Check-up & Counselling">
        <form onSubmit={handleAddCheckup} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Check-up Date *</label>
              <input
                type="date"
                required
                value={checkupForm.checkup_date}
                onChange={(e) => setCheckupForm({ ...checkupForm, checkup_date: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Visit Type</label>
              <select
                value={checkupForm.visit_type}
                onChange={(e) =>
                  setCheckupForm({
                    ...checkupForm,
                    visit_type: e.target.value as "postnatal" | "routine_awc" | "rbsk_screening" | "phc_referral",
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              >
                <option value="routine_awc">Routine AWC</option>
                <option value="postnatal">Postnatal</option>
                <option value="rbsk_screening">RBSK Screening</option>
                <option value="phc_referral">PHC Referral</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#0F2942]">Temp (°C)</label>
              <input
                type="number"
                step="0.1"
                value={checkupForm.temperature_c}
                onChange={(e) => setCheckupForm({ ...checkupForm, temperature_c: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0F2942]">Clinical / AWC Findings *</label>
            <textarea
              rows={2}
              required
              value={checkupForm.findings}
              onChange={(e) => setCheckupForm({ ...checkupForm, findings: e.target.value })}
              placeholder="e.g. Child active, appetite normal, growth reviewed"
              className="w-full rounded-lg border border-slate-300 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0F2942]">Counselling Given</label>
            <textarea
              rows={2}
              value={checkupForm.counselling_given}
              onChange={(e) => setCheckupForm({ ...checkupForm, counselling_given: e.target.value })}
              placeholder="e.g. Maternal & child diet counselling"
              className="w-full rounded-lg border border-slate-300 p-2.5"
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F2942]">
              <input
                type="checkbox"
                checked={checkupForm.vitamin_a_given}
                onChange={(e) => setCheckupForm({ ...checkupForm, vitamin_a_given: e.target.checked })}
                className="h-4 w-4 accent-[#0D9488]"
              />
              Vitamin A Dose Given
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F2942]">
              <input
                type="checkbox"
                checked={checkupForm.deworming_given}
                onChange={(e) => setCheckupForm({ ...checkupForm, deworming_given: e.target.checked })}
                className="h-4 w-4 accent-[#0D9488]"
              />
              Deworming (Albendazole) Given
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCheckupOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingCheckup}>
              {savingCheckup ? "Saving..." : "Save Check-up"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.caption} (${previewDoc.original_filename})` : "MCP Document Preview"}
      >
        {previewDoc && (
          <div className="space-y-3">
            <div className="max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-2">
              <SecureMCPImage doc={previewDoc} className="mx-auto max-h-[65vh] rounded-lg object-contain" />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Uploaded: {new Date(previewDoc.uploaded_at).toLocaleString("en-IN")}</span>
              <span>{(previewDoc.file_size_bytes / 1024).toFixed(1)} KB • Protected Access</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
