const DB_NAME = 'upbhulekh_cache_db';
const DB_VERSION = 1;
const STORE_NAME = 'entries';

let dbPromise = null;

const openDb = () => {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB open failed, falling back to localStorage:', request.error);
        resolve(null);
      };
    } catch (e) {
      console.warn('IndexedDB unavailable:', e);
      resolve(null);
    }
  });

  return dbPromise;
};

const idbGet = async (key) => {
  const db = await openDb();
  if (!db) return undefined;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
};

const idbSet = async (key, value) => {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({ key, ...value });
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
};

const idbDelete = async (key) => {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
};

const idbClearAll = async () => {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
};

const readLegacyLocalStorage = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(key);
    return null;
  }
};

export const CacheService = {
  /**
   * Read a cached entry from IndexedDB (falling back to legacy localStorage if present).
   * If ttlMs is provided, expired entries are deleted and null is returned.
   */
  async get(key, ttlMs = null) {
    const idbEntry = await idbGet(key);
    if (idbEntry && typeof idbEntry === 'object' && 'data' in idbEntry) {
      if (
        ttlMs !== null &&
        (typeof idbEntry.timestamp !== 'number' || Date.now() - idbEntry.timestamp >= ttlMs)
      ) {
        await idbDelete(key);
        return null;
      }
      return idbEntry.data;
    }

    // Migrate or read from legacy localStorage
    const legacy = readLegacyLocalStorage(key);
    if (!legacy) return null;

    // Village cache previously stored a plain array without { data, timestamp }
    if (Array.isArray(legacy)) {
      if (legacy.length === 0) return null;
      await idbSet(key, { data: legacy, timestamp: Date.now() });
      localStorage.removeItem(key);
      return legacy;
    }

    if (typeof legacy === 'object' && 'data' in legacy) {
      if (
        ttlMs !== null &&
        (typeof legacy.timestamp !== 'number' || Date.now() - legacy.timestamp >= ttlMs)
      ) {
        localStorage.removeItem(key);
        return null;
      }
      await idbSet(key, { data: legacy.data, timestamp: legacy.timestamp || Date.now() });
      localStorage.removeItem(key);
      return legacy.data;
    }

    return null;
  },

  async set(key, data) {
    const entry = { data, timestamp: Date.now() };
    const saved = await idbSet(key, entry);
    if (saved) {
      // Remove any legacy localStorage copy so we don't duplicate storage
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore
      }
      return true;
    }

    // Fallback when IndexedDB is unavailable
    try {
      localStorage.setItem(key, JSON.stringify(entry));
      return true;
    } catch {
      return false;
    }
  },

  async remove(key) {
    await idbDelete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },

  async clearCaches(prefixes = ['village_', 'fasli_', 'searchresult_', 'owners_']) {
    await idbClearAll();
    try {
      Object.keys(localStorage).forEach((key) => {
        if (prefixes.some((prefix) => key.startsWith(prefix))) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore
    }
  }
};
