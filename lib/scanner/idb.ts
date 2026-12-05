/** IndexedDB minimal (sans dépendance) pour le scanner hors ligne. */
import type { DeviceScan, Manifest } from "@/lib/scan/types";

const DB = "madewo-scanner";
const VERSION = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("manifests"))
        db.createObjectStore("manifests", { keyPath: "subEventId" });
      if (!db.objectStoreNames.contains("queue"))
        db.createObjectStore("queue", { keyPath: "clientId" }).createIndex(
          "subEventId",
          "subEventId",
        );
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export const idb = {
  getManifest: (subEventId: string) =>
    run<Manifest | undefined>("manifests", "readonly", (s) =>
      s.get(subEventId),
    ),
  putManifest: (m: Manifest) => run("manifests", "readwrite", (s) => s.put(m)),
  enqueue: (scan: DeviceScan) => run("queue", "readwrite", (s) => s.put(scan)),
  pending: (subEventId: string) =>
    run<DeviceScan[]>("queue", "readonly", (s) =>
      s.index("subEventId").getAll(subEventId),
    ),
  remove: async (clientIds: string[]) => {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("queue", "readwrite");
      clientIds.forEach((id) => tx.objectStore("queue").delete(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  },
};

/** Identifiant stable de l'appareil (pour tracer les scans). */
export function deviceId() {
  try {
    let id = localStorage.getItem("mdw-device");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("mdw-device", id);
    }
    return id;
  } catch {
    return "unknown-device";
  }
}

/** Supprime les listes d'invités téléchargées et les pages du scanner en cache (déconnexion). */
export async function forgetOfflineGuestLists() {
  if (typeof indexedDB !== "undefined") {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("manifests", "readwrite");
      tx.objectStore("manifests").clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }
  if (typeof caches !== "undefined") await caches.delete("scanner-pages");
}
