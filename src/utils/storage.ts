/**
 * Dual-layer persistent save storage:
 * - Synchronous localStorage primary (instant startup on Android, iOS, PC, laptop).
 * - Serialized asynchronous IndexedDB mirror backup with generation guard so
 *   reset/save operations never race and browser eviction keeps exact progress.
 * - Save key bumped to v2 to cleanly reset legacy v1 saves once to 0.
 */

const DB_NAME = 'sfera_kuch_db';
const STORE_NAME = 'saves';
const RECORD_KEY = 'primary_v2';
const LEGACY_RECORD_KEYS = ['primary_v1'] as const;

let pendingIdbOp: Promise<void> = Promise.resolve();
let writeGeneration = 0;

function enqueueIdbOp(fn: () => Promise<void>): Promise<void> {
  pendingIdbOp = pendingIdbOp.then(fn, fn);
  return pendingIdbOp;
}

function openSaveDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function requestPersistentStorage(): void {
  if (typeof navigator === 'undefined') return;
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export function clearLegacySaves(legacyStorageKeys: readonly string[]): void {
  if (typeof window !== 'undefined') {
    for (const key of legacyStorageKeys) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore
      }
    }
  }
  void enqueueIdbOp(async () => {
    const db = await openSaveDb();
    if (!db) return;
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const legacyKey of LEGACY_RECORD_KEYS) {
          store.delete(legacyKey);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {
      // Ignore
    } finally {
      db.close();
    }
  });
}

export function writeLocalSave(storageKey: string, serialized: string): void {
  if (typeof window === 'undefined') return;
  const gen = ++writeGeneration;
  try {
    window.localStorage.setItem(storageKey, serialized);
  } catch {
    // Ignore quota issues
  }
  void writeIndexedDbBackup(serialized, gen);
}

export function readLocalSave(storageKey: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function writeIndexedDbBackup(serialized: string, expectedGen?: number): Promise<void> {
  return enqueueIdbOp(async () => {
    if (expectedGen !== undefined && expectedGen !== writeGeneration) return;
    const db = await openSaveDb();
    if (!db) return;
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(serialized, RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {
      // Ignore write failures
    } finally {
      db.close();
    }
  });
}

export async function readIndexedDbBackup(): Promise<string | null> {
  await pendingIdbOp;
  const db = await openSaveDb();
  if (!db) return null;
  try {
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
      req.onsuccess = () => {
        resolve(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export function clearAllSaves(storageKey: string): void {
  const gen = ++writeGeneration;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  }
  void enqueueIdbOp(async () => {
    if (gen !== writeGeneration) return;
    const db = await openSaveDb();
    if (!db) return;
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {
      // Ignore
    } finally {
      db.close();
    }
  });
}
