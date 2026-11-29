import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Droplets, Lock, ShieldAlert } from "lucide-react";
import { Button, Card, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { AnemiaScreening, ChildSummary } from "@/types";

export function AnemiaScreeningPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const canRecord = hasPermission("record_anemia");
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [screenings, setScreenings] = useState<AnemiaScreening[]>([]);
  const [childId, setChildId] = useState<number>(0);
  const [screeningDate, setScreeningDate] = useState(new Date().toISOString().slice(0, 10));
  const [hbVal, setHbVal] = useState("10.4");
  const [unit, setUnit] = useState<"g/dL" | "g/L">("g/dL");
  const [method, setMethod] = useState("digital_hemoglobinometer");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        apiRequest<{ items: ChildSummary[] }>("/children?page=1&page_size=100"),
        apiRequest<{ items: AnemiaScreening[] }>("/anemia/overview"),
      ]);
      setChildren(cRes.items);
      if (cRes.items.length > 0 && !childId) setChildId(cRes.items[0].id);
      setScreenings(aRes.items);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<AnemiaScreening>("/anemia/screenings", {
        method: "POST",
        body: JSON.stringify({
          child_id: childId,
          screening_date: screeningDate,
          hemoglobin_value: Number(hbVal),
          unit,
          testing_method: method,
          notes,
        }),
      });
      addToast(
        "Screening Recorded",
        `Adjusted Hb ${res.altitude_adjusted_hb_g_dl} g/dL — ${res.screening_status.replace(/_/g, " ")}`,
        res.screening_status === "within_reference" ? "success" : "warning"
      );
      setNotes("");
      loadData();
    } catch (err) {
      addToast("Screening Blocked / Error", err instanceof Error ? err.message : "Failed to record.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.anemia")}</h1>
          <StatusBadge tone="sky">WHO 2024 Haemoglobin Cutoffs</StatusBadge>
        </div>
        <p className="text-sm text-slate-600">
          Age-specific and altitude-adjusted hemoglobin record management for authorized healthcare professionals.
        </p>
      </div>

      {/* Mandatory Clinical Safety Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
        <div>
          <strong>Clinical Safety Rule:</strong> POSHANPULSE is a screening and record-management tool — NOT a diagnostic medical device. Anemia is never inferred from facial appearance or photographs, and the platform never prescribes iron supplements or dosages.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2">
            <Droplets className="h-5 w-5 text-[#E11D48]" />
            <h2 className="text-base font-bold text-[#0F2942]">Record Hemoglobin Screening</h2>
          </div>

          {!canRecord ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <Lock className="h-4 w-4" />
                Authorized Healthcare Role Required
              </div>
              <p className="mt-1.5">
                Backend RBAC restricts hemoglobin screening entry to <strong>Healthcare Professionals</strong> and <strong>Administrators</strong>. Sign in as <code>dr.meera@poshanpulse.in</code> to record screenings.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold">Child *</label>
                <select
                  value={childId}
                  onChange={(e) => setChildId(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  {children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.child_uid} — {c.full_name} ({c.age_months}m)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Screening Date *</label>
                <input
                  type="date"
                  value={screeningDate}
                  onChange={(e) => setScreeningDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Hemoglobin Value *</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hbVal}
                    onChange={(e) => setHbVal(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Unit *</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as "g/dL" | "g/L")}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    <option value="g/dL">g/dL</option>
                    <option value="g/L">g/L</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Testing Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="digital_hemoglobinometer">Digital Hemoglobinometer</option>
                  <option value="hemocue">HemoCue Point-of-Care</option>
                  <option value="cyanmethemoglobin_lab">Lab Cyanmethemoglobin</option>
                  <option value="sahli_method">Sahli&apos;s Method</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Clinical Screening Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Evaluating WHO Cutoffs..." : t("btn.recordScreening")}
              </Button>
            </form>
          )}
        </Card>

        <Card className="overflow-hidden lg:col-span-8">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-base font-bold text-[#0F2942]">Authorized Hemoglobin Screening Log</h2>
            <p className="text-xs text-slate-500">
              Evaluated against WHO Guideline on Haemoglobin Cutoffs to Define Anaemia (2024): 6–23m (&lt;10.5), 24–59m (&lt;11.0), 5–11y (&lt;11.5), 12–14y (&lt;12.0 g/dL).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Child</th>
                  <th className="px-4 py-3">Date &amp; Method</th>
                  <th className="px-4 py-3">Adj. Hb (g/dL)</th>
                  <th className="px-4 py-3">WHO 2024 Threshold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Verified By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {screenings.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => s.child_id && navigate(`/app/children/${s.child_id}`)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0F2942]">{s.child_name}</div>
                      <div className="font-mono text-[10px] text-[#0D9488]">{s.child_uid}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{s.screening_date}</div>
                      <div className="text-[10px] text-slate-400">{s.testing_method.replace(/_/g, " ")}</div>
                    </td>
                    <td className="px-4 py-3 text-sm font-extrabold tabular-nums text-[#0F2942]">
                      {s.altitude_adjusted_hb_g_dl}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[11px] text-slate-600">{s.threshold_used}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(s.screening_status)}>
                        {s.screening_status.replace(/_/g, " ")}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">{s.recorded_by_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
