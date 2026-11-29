import React, { useEffect, useState } from "react";
import { DatabaseBackup, Globe, RefreshCw, Shield, WifiOff } from "lucide-react";
import { Button, Card, StatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGES, LanguageCode } from "@/i18n/translations";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { useToast } from "@/context/ToastContext";
import { apiRequest } from "@/services/api";
import { removeOfflineMutation } from "@/services/offlineDb";
import { User } from "@/types";

export function SettingsPage() {
  const { user, hasPermission } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { isOnline, simulatedOffline, setSimulatedOffline, mutations, pendingCount, syncNow, refreshQueue, lastSyncMessage } = useSync();
  const { addToast } = useToast();

  const [usersList, setUsersList] = useState<User[]>([]);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (hasPermission("manage_users") && isOnline) {
      apiRequest<{ users: User[] }>("/auth/users")
        .then((res) => setUsersList(res.users))
        .catch(() => undefined);
    }
  }, [hasPermission, isOnline]);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await apiRequest("/demo/reset", { method: "POST" });
      addToast("Demo Data Reset", "Database restored to 22 fictional baseline records.", "success");
    } catch (err) {
      addToast("Reset Failed", err instanceof Error ? err.message : "Failed to reset demo.", "error");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F2942]">{t("nav.settings")}</h1>
        <p className="text-sm text-slate-600">
          Language preferences, offline PWA synchronization queue, role permissions, and demo controls.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Language & Profile */}
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#0D9488]" />
            <h2 className="text-base font-bold text-[#0F2942]">Language &amp; Active Profile</h2>
          </div>
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <p><strong>Name:</strong> {user?.full_name}</p>
              <p className="mt-1"><strong>Role:</strong> {user?.role_display_name}</p>
              <p className="mt-1"><strong>Centre Scope:</strong> {user?.centre_name || t("top.allCentres")}</p>
            </div>
            <div>
              <label className="mb-1.5 block font-semibold">Application Language (EN / HI / OR)</label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <Button
                    key={l.code}
                    size="sm"
                    variant={lang === l.code ? "primary" : "outline"}
                    onClick={() => setLang(l.code as LanguageCode)}
                  >
                    {l.native} ({l.label})
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Offline PWA & Synchronization Panel */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <WifiOff className="h-5 w-5 text-[#0284C7]" />
              <h2 className="text-base font-bold text-[#0F2942]">Offline-First PWA &amp; Sync Queue</h2>
            </div>
            <StatusBadge tone={isOnline ? "mint" : "amber"}>{isOnline ? t("sync.online") : t("sync.offline")}</StatusBadge>
          </div>
          <p className="text-xs text-slate-600">
            Test offline-first data entry right in the browser: toggle Simulated Offline Mode, create a child or growth measurement, then restore online mode to trigger conflict-aware IndexedDB sync.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={simulatedOffline ? "primary" : "outline"}
              onClick={() => setSimulatedOffline(!simulatedOffline)}
            >
              {simulatedOffline ? "Go Back Online" : "Simulate Offline Mode"}
            </Button>
            <Button size="sm" disabled={!isOnline || pendingCount === 0} onClick={syncNow}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t("sync.syncNow")} ({pendingCount})
            </Button>
          </div>

          {lastSyncMessage && <p className="mt-2 text-xs font-medium text-[#0D9488]">{lastSyncMessage}</p>}

          <div className="mt-4 space-y-2">
            {mutations.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">IndexedDB sync queue is clean (0 pending).</p>
            ) : (
              mutations.map((m) => (
                <div key={m.client_mutation_id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#0F2942]">{m.label}</p>
                    <p className="text-[11px] text-slate-500">
                      Status: <strong>{m.status}</strong> {m.error_message ? `— ${m.error_message}` : ""}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await removeOfflineMutation(m.client_mutation_id);
                      refreshQueue();
                    }}
                  >
                    Discard
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Administrator Controls */}
      {hasPermission("reset_demo") && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#0F2942]" />
                <h2 className="text-base font-bold text-[#0F2942]">Administrator User &amp; Demo Controls</h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Manage authorized demo accounts or reset the database back to its initial 22-child hackathon seed state.
              </p>
            </div>
            <Button variant="danger" size="sm" disabled={resetting} onClick={handleResetDemo}>
              <DatabaseBackup className="h-4 w-4" />
              {resetting ? "Resetting..." : "Reset Demo Data"}
            </Button>
          </div>

          {usersList.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Assigned Centre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2 font-semibold">{u.full_name}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{u.email}</td>
                      <td className="px-3 py-2">{u.role_display_name}</td>
                      <td className="px-3 py-2 text-slate-600">{u.centre_name || "All Centres"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
