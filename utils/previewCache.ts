/**
 * Lightweight IndexedDB cache for synthesized voice preview WAV buffers.
 * Falls back safely to an in-memory Map when IndexedDB is unavailable or blocked.
 * Avoids storing large base64 audio payloads inside localStorage's ~5 MB quota.
 */
const DB_NAME = 'tiwary_voice_studio_cache';
const STORE_NAME = 'voice_previews';
const DB_VERSION = 1;
const MAX_MEMORY_ENTRIES = 24;

const memoryCache = new Map<string, ArrayBuffer>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

const openCacheDb = (): Promise<IDBDatabase | null> => {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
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
  return dbPromise;
};

export const getCachedVoicePreview = async (key: string): Promise<ArrayBuffer | null> => {
  const mem = memoryCache.get(key);
  if (mem) return mem;

  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const result = req.result;
        if (result instanceof ArrayBuffer) {
          memoryCache.set(key, result);
          resolve(result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const setCachedVoicePreview = async (key: string, buffer: ArrayBuffer): Promise<void> => {
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, buffer);

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(buffer, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
};
