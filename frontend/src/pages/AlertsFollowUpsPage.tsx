import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarPlus, CheckCircle2, ClipboardList, Clock } from "lucide-react";
import { Button, Card, Modal, StatusBadge, statusToTone } from "@/components/ui/primitives";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { AlertItem, ChildSummary, FollowUpItem } from "@/types";

interface WorkerOption {
  id: number;
  full_name: string;
  role_display_name: string;
  centre_name: string;
}

export function AlertsFollowUpsPage() {
  const [searchParams] = useSearchParams();
  const { t } = useI18n();
  const { isOnline, queueMutation } = useSync();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Create Follow-up Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [fuChildId, setFuChildId] = useState<number>(Number(searchParams.get("childId")) || 0);
  const [fuAlertId, setFuAlertId] = useState<number | null>(null);
  const [fuWorkerId, setFuWorkerId] = useState<number>(0);
  const [fuDate, setFuDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [fuPriority, setFuPriority] = useState<"high" | "medium" | "routine">("medium");
  const [fuPlan, setFuPlan] = useState("");
  const [fuNotes, setFuNotes] = useState("");

  // Update Follow-up Modal
  const [editingFu, setEditingFu] = useState<FollowUpItem | null>(null);
  const [editStatus, setEditStatus] = useState<FollowUpItem["status"]>("in_progress");
  const [editNotes, setEditNotes] = useState("");
  const [editOutcome, setEditOutcome] = useState("");

  const loadAll = async () => {
    if (!isOnline) return;
    try {
      const [aRes, fRes, wRes, cRes] = await Promise.all([
        apiRequest<{ items: AlertItem[] }>("/alerts"),
        apiRequest<{ items: FollowUpItem[] }>("/follow-ups"),
        apiRequest<{ workers: WorkerOption[] }>("/workers"),
        apiRequest<{ items: ChildSummary[] }>("/children?page=1&page_size=100"),
      ]);
      setAlerts(aRes.items);
      setFollowUps(fRes.items);
      setWorkers(wRes.workers);
      setChildren(cRes.items);
      if (wRes.workers.length > 0 && !fuWorkerId) setFuWorkerId(wRes.workers[0].id);
      if (cRes.items.length > 0 && !fuChildId) setFuChildId(cRes.items[0].id);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, [isOnline]);

  const openCreateFromAlert = (alert: AlertItem) => {
    setFuChildId(alert.child_id);
    setFuAlertId(alert.id);
    setFuPriority(alert.priority);
    setFuPlan(alert.recommended_action);
    setFuNotes(`Linked to alert: ${alert.title}`);
    setCreateOpen(true);
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/follow-ups", {
        method: "POST",
        body: JSON.stringify({
          child_id: fuChildId,
          alert_id: fuAlertId,
          assigned_to_user_id: fuWorkerId || null,
          scheduled_date: fuDate,
          priority: fuPriority,
          action_plan: fuPlan,
          notes: fuNotes,
        }),
      });
      addToast("Follow-up Scheduled", "Simulated reminder notification generated for assigned worker.", "success");
      setCreateOpen(false);
      setFuAlertId(null);
      loadAll();
    } catch (err) {
      addToast("Error", err instanceof Error ? err.message : "Could not schedule follow-up.", "error");
    }
  };

  const handleUpdateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFu) return;

    const payload = {
      status: editStatus,
      notes: editNotes,
      outcome: editOutcome,
    };

    if (!isOnline) {
      await queueMutation("follow_up_update", `Update Follow-up #${editingFu.id} (${editStatus})`, {
        follow_up_id: editingFu.id,
        ...payload,
      });
      addToast("Saved Offline", t("err.offlineSaved"), "warning");
      setEditingFu(null);
      return;
    }

    try {
      await apiRequest(`/follow-ups/${editingFu.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      addToast("Follow-up Updated", `Status set to ${editStatus.replace(/_/g, " ")}.`, "success");
      setEditingFu(null);
      loadAll();
    } catch (err) {
      addToast("Update Failed", err instanceof Error ? err.message : "Error updating follow-up.", "error");
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (priorityFilter && a.priority !== priorityFilter) return false;
    if (statusFilter && a.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.alerts")}</h1>
          <p className="text-sm text-slate-600">
            Rule-driven alert prioritization, worker assignment, and complete follow-up outcome tracking.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <CalendarPlus className="h-4 w-4" />
          {t("btn.createFollowup")}
        </Button>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-3 p-4 text-xs">
        <span className="font-semibold text-slate-600">Filter Alerts:</span>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
        >
          <option value="">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="routine">Routine</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
        >
          <option value="">All Alert Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </Card>

      {/* Alerts Section */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
          <AlertTriangle className="h-5 w-5 text-[#E11D48]" />
          <h2 className="text-base font-bold text-[#0F2942]">Active &amp; Historical Alerts ({filteredAlerts.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Child</th>
                <th className="px-4 py-3">Alert &amp; Rule</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAlerts.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => navigate(`/app/children/${a.child_id}`)}
                      className="text-left font-bold text-[#0F2942] hover:text-[#0D9488]"
                    >
                      {a.child_name}
                    </button>
                    <div className="font-mono text-[10px] text-slate-500">{a.child_uid} • {a.centre_name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0F2942]">{a.title}</div>
                    <div className="text-[10px] text-slate-500">{a.rule_reference}</div>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-slate-600">{a.reason}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={statusToTone(a.priority)}>{a.priority.toUpperCase()}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={statusToTone(a.status)}>{a.status.replace(/_/g, " ")}</StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {a.status !== "resolved" ? (
                      <Button size="sm" variant="outline" onClick={() => openCreateFromAlert(a)}>
                        Schedule Follow-up
                      </Button>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Follow-up Management Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
          <ClipboardList className="h-5 w-5 text-[#0D9488]" />
          <h2 className="text-base font-bold text-[#0F2942]">Follow-up Tasks &amp; Outcomes ({followUps.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Child</th>
                <th className="px-4 py-3">Scheduled Date</th>
                <th className="px-4 py-3">Assigned Worker</th>
                <th className="px-4 py-3">Action Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Outcome / Notes</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {followUps.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => navigate(`/app/children/${f.child_id}`)}
                      className="text-left font-bold text-[#0F2942] hover:text-[#0D9488]"
                    >
                      {f.child_name}
                    </button>
                    <div className="font-mono text-[10px] text-slate-500">{f.child_uid}</div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <div className="font-medium text-[#0F2942]">{f.scheduled_date}</div>
                    {f.is_overdue && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E11D48]">
                        <Clock className="h-3 w-3" /> OVERDUE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{f.assigned_to_name}</td>
                  <td className="max-w-xs px-4 py-3 text-slate-700">{f.action_plan}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={statusToTone(f.status)}>{f.status.replace(/_/g, " ")}</StatusBadge>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-slate-600">{f.outcome || f.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingFu(f);
                        setEditStatus(f.status);
                        setEditNotes(f.notes);
                        setEditOutcome(f.outcome);
                      }}
                    >
                      Update
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Schedule Follow-up Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule Follow-up Task">
        <form onSubmit={handleCreateFollowUp} className="space-y-3.5 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Child *</label>
            <select
              value={fuChildId}
              onChange={(e) => setFuChildId(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.child_uid} — {c.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Assign Worker *</label>
              <select
                value={fuWorkerId}
                onChange={(e) => setFuWorkerId(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
              >
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.full_name} ({w.role_display_name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Scheduled Date *</label>
              <input
                type="date"
                value={fuDate}
                onChange={(e) => setFuDate(e.target.value)}
                required
                className="h-9 w-full rounded-lg border border-slate-300 px-3"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Priority</label>
            <select
              value={fuPriority}
              onChange={(e) => setFuPriority(e.target.value as "high" | "medium" | "routine")}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="routine">Routine</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Action Plan *</label>
            <textarea
              required
              rows={2}
              value={fuPlan}
              onChange={(e) => setFuPlan(e.target.value)}
              placeholder="e.g. Home visit for dietary counselling and repeat anthropometry"
              className="w-full rounded-lg border border-slate-300 p-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Notes</label>
            <textarea
              rows={2}
              value={fuNotes}
              onChange={(e) => setFuNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {t("btn.cancel")}
            </Button>
            <Button type="submit">{t("btn.createFollowup")}</Button>
          </div>
        </form>
      </Modal>

      {/* Update Follow-up Status & Outcome Modal */}
      <Modal
        open={Boolean(editingFu)}
        onClose={() => setEditingFu(null)}
        title={`Update Follow-up: ${editingFu?.child_name || ""}`}
        subtitle={`Child ID: ${editingFu?.child_uid || ""} • Scheduled: ${editingFu?.scheduled_date || ""}`}
      >
        <form onSubmit={handleUpdateFollowUp} className="space-y-3.5 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Follow-up Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as FollowUpItem["status"])}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
            >
              <option value="pending">Pending</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="referred">Referred (PHC / NRC)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Visit / Counselling Notes</label>
            <textarea
              rows={2}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Outcome Summary</label>
            <textarea
              rows={2}
              value={editOutcome}
              onChange={(e) => setEditOutcome(e.target.value)}
              placeholder="e.g. Caregiver briefed on ragi-dal diet; PHC checkup completed"
              className="w-full rounded-lg border border-slate-300 p-2"
            />
          </div>
          {editingFu && editingFu.history.length > 0 && (
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="mb-1 font-bold text-[#0F2942]">Activity History:</p>
              {editingFu.history.map((h, i) => (
                <p key={i} className="text-[11px] text-slate-600">
                  • {h.event} ({h.actor})
                </p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingFu(null)}>
              {t("btn.cancel")}
            </Button>
            <Button type="submit">
              <CheckCircle2 className="h-4 w-4" />
              Save Follow-up Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
