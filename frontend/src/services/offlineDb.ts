import { openDB, DBSchema } from "idb";
import { ChildSummary, OfflineMutationRecord } from "@/types";

interface PoshanDB extends DBSchema {
  cachedChildren: {
    key: number;
    value: ChildSummary;
  };
  cachedMeta: {
    key: string;
    value: { key: string; data: unknown; updated_at: string };
  };
  pendingMutations: {
    key: string;
    value: OfflineMutationRecord;
  };
}

const DB_NAME = "poshanpulse-offline-db";
const DB_VERSION = 1;

async function getDb() {
  return openDB<PoshanDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("cachedChildren")) {
        db.createObjectStore("cachedChildren", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("cachedMeta")) {
        db.createObjectStore("cachedMeta", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("pendingMutations")) {
        db.createObjectStore("pendingMutations", { keyPath: "client_mutation_id" });
      }
    },
  });
}

export async function cacheChildrenList(children: ChildSummary[]) {
  const db = await getDb();
  const tx = db.transaction("cachedChildren", "readwrite");
  for (const child of children) {
    await tx.store.put(child);
  }
  await tx.done;
}

export async function getCachedChildren(): Promise<ChildSummary[]> {
  const db = await getDb();
  return db.getAll("cachedChildren");
}

export async function cacheMeta(key: string, data: unknown) {
  const db = await getDb();
  await db.put("cachedMeta", { key, data, updated_at: new Date().toISOString() });
}

export async function getCachedMeta<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.get("cachedMeta", key);
  return row ? (row.data as T) : null;
}

export async function enqueueOfflineMutation(mutation: OfflineMutationRecord) {
  const db = await getDb();
  await db.put("pendingMutations", mutation);
}

export async function getAllOfflineMutations(): Promise<OfflineMutationRecord[]> {
  const db = await getDb();
  const all = await db.getAll("pendingMutations");
  return all.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function updateOfflineMutation(mutation: OfflineMutationRecord) {
  const db = await getDb();
  await db.put("pendingMutations", mutation);
}

export async function removeOfflineMutation(clientMutationId: string) {
  const db = await getDb();
  await db.delete("pendingMutations", clientMutationId);
}

export async function clearSyncedMutations() {
  const db = await getDb();
  const all = await db.getAll("pendingMutations");
  const tx = db.transaction("pendingMutations", "readwrite");
  for (const m of all) {
    if (m.status === "synced") {
      await tx.store.delete(m.client_mutation_id);
    }
  }
  await tx.done;
}
