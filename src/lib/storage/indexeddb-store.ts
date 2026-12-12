/**
 * Zero-dependency Native IndexedDB Persistence Layer for FlowStage
 * Stores large personal RAG knowledge documents & binary assets cleanly
 * without hitting the 5MB localStorage ceiling.
 */

const DB_NAME = "flowstage_db_v1";
const DB_VERSION = 1;
const STORE_RAG_DOCS = "rag_documents";
const STORE_ASSETS = "binary_assets";

function openFlowStageDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_RAG_DOCS)) {
          db.createObjectStore(STORE_RAG_DOCS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGetAllRagDocs<T>(): Promise<T[]> {
  const db = await openFlowStageDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_RAG_DOCS, "readonly");
      const store = tx.objectStore(STORE_RAG_DOCS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function idbPutRagDoc<T extends { id: string }>(
  doc: T
): Promise<boolean> {
  const db = await openFlowStageDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_RAG_DOCS, "readwrite");
      tx.objectStore(STORE_RAG_DOCS).put(doc);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbDeleteRagDoc(id: string): Promise<boolean> {
  const db = await openFlowStageDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_RAG_DOCS, "readwrite");
      tx.objectStore(STORE_RAG_DOCS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbPutAsset(
  key: string,
  value: string
): Promise<boolean> {
  const db = await openFlowStageDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, "readwrite");
      tx.objectStore(STORE_ASSETS).put({ key, value, updatedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetAsset(key: string): Promise<string | null> {
  const db = await openFlowStageDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, "readonly");
      const req = tx.objectStore(STORE_ASSETS).get(key);
      req.onsuccess = () => {
        const res = req.result as { value?: string } | undefined;
        resolve(res?.value ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
