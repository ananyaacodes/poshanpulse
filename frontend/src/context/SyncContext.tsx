import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import {
  clearSyncedMutations,
  enqueueOfflineMutation,
  getAllOfflineMutations,
  updateOfflineMutation,
} from "@/services/offlineDb";
import { OfflineMutationRecord, SyncState } from "@/types";

interface SyncContextValue {
  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (val: boolean) => void;
  syncState: SyncState;
  pendingCount: number;
  mutations: OfflineMutationRecord[];
  lastSyncMessage: string;
  queueMutation: (
    entityType: OfflineMutationRecord["entity_type"],
    label: string,
    payload: Record<string, unknown>
  ) => Promise<OfflineMutationRecord>;
  syncNow: () => Promise<void>;
  refreshQueue: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue>({
  isOnline: true,
  simulatedOffline: false,
  setSimulatedOffline: () => undefined,
  syncState: "online",
  pendingCount: 0,
  mutations: [],
  lastSyncMessage: "",
  queueMutation: async () => ({
    client_mutation_id: "",
    entity_type: "child",
    label: "",
    payload: {},
    client_updated_at: "",
    status: "pending",
    created_at: "",
  }),
  syncNow: async () => undefined,
  refreshQueue: async () => undefined,
});

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [browserOnline, setBrowserOnline] = useState<boolean>(navigator.onLine);
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [mutations, setMutations] = useState<OfflineMutationRecord[]>([]);
  const [syncState, setSyncState] = useState<SyncState>(navigator.onLine ? "online" : "offline");
  const [lastSyncMessage, setLastSyncMessage] = useState<string>("");

  const isOnline = browserOnline && !simulatedOffline;

  const refreshQueue = useCallback(async () => {
    const all = await getAllOfflineMutations();
    setMutations(all);
    const pending = all.filter((m) => m.status === "pending").length;
    const failed = all.some((m) => m.status === "failed" || m.status === "conflict");
    if (!isOnline) {
      setSyncState("offline");
    } else if (pending > 0) {
      setSyncState("sync_pending");
    } else if (failed) {
      setSyncState("sync_failed");
    } else {
      setSyncState((prev) => (prev === "sync_completed" ? "sync_completed" : "online"));
    }
  }, [isOnline]);

  const syncNow = useCallback(async () => {
    if (!isOnline) {
      setSyncState("offline");
      return;
    }
    const all = await getAllOfflineMutations();
    const pending = all.filter((m) => m.status === "pending");
    if (pending.length === 0) {
      setSyncState("online");
      return;
    }

    try {
      const res = await apiRequest<{
        results: Array<{
          client_mutation_id: string;
          status: "synced" | "conflict" | "failed";
          server_entity_id: number | null;
          message: string;
        }>;
      }>("/sync/batch", {
        method: "POST",
        body: JSON.stringify({
          mutations: pending.map((m) => ({
            client_mutation_id: m.client_mutation_id,
            entity_type: m.entity_type,
            client_updated_at: m.client_updated_at,
            payload: m.payload,
          })),
        }),
      });

      let hasFailures = false;
      let syncedCount = 0;
      for (const r of res.results) {
        const orig = pending.find((p) => p.client_mutation_id === r.client_mutation_id);
        if (!orig) continue;
        if (r.status === "synced") {
          syncedCount += 1;
        } else {
          hasFailures = true;
        }
        await updateOfflineMutation({
          ...orig,
          status: r.status,
          error_message: r.status === "synced" ? undefined : r.message,
        });
      }
      await clearSyncedMutations();
      const updated = await getAllOfflineMutations();
      setMutations(updated);
      if (hasFailures) {
        setSyncState("sync_failed");
        setLastSyncMessage(`Synchronized ${syncedCount} record(s); some items require conflict/error review.`);
      } else {
        setSyncState("sync_completed");
        setLastSyncMessage(`Synchronized ${syncedCount} offline record(s) cleanly.`);
      }
    } catch {
      setSyncState("sync_failed");
      setLastSyncMessage("Sync failed due to network or server error.");
    }
  }, [isOnline]);

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    refreshQueue();
  }, [refreshQueue]);

  useEffect(() => {
    if (isOnline) {
      getAllOfflineMutations().then((all) => {
        if (all.some((m) => m.status === "pending")) {
          syncNow();
        }
      });
    }
  }, [isOnline, syncNow]);

  const queueMutation = async (
    entityType: OfflineMutationRecord["entity_type"],
    label: string,
    payload: Record<string, unknown>
  ) => {
    const rec: OfflineMutationRecord = {
      client_mutation_id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      entity_type: entityType,
      label,
      payload,
      client_updated_at: new Date().toISOString(),
      status: "pending",
      created_at: new Date().toISOString(),
    };
    await enqueueOfflineMutation(rec);
    await refreshQueue();
    return rec;
  };

  const pendingCount = mutations.filter((m) => m.status === "pending").length;

  return (
    <SyncContext.Provider
      value={{
        isOnline,
        simulatedOffline,
        setSimulatedOffline,
        syncState,
        pendingCount,
        mutations,
        lastSyncMessage,
        queueMutation,
        syncNow,
        refreshQueue,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  return useContext(SyncContext);
}
