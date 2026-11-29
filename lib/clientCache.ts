'use client';

const PREFIX = 'qpos:cache:';
const VERSION = 'v1';

type Entry = { v: unknown; t: number };

const memory = new Map<string, Entry>();

function fullKey(key: string): string {
  return `${PREFIX}${VERSION}:${key}`;
}

export function readCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  const k = fullKey(key);
  const mem = memory.get(k);
  if (mem) return mem.v as T;
  try {
    const raw = window.localStorage.getItem(k);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Entry;
    memory.set(k, parsed);
    return parsed.v as T;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  const k = fullKey(key);
  const entry: Entry = { v: value, t: Date.now() };
  memory.set(k, entry);
  try {
    window.localStorage.setItem(k, JSON.stringify(entry));
  } catch {
    // ignore quota / private-mode failures
  }
  writeCacheIDB(k, value);
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('no indexedDB'));
      return;
    }
    const req = indexedDB.open('qpos', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('cache')) req.result.createObjectStore('cache');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function writeCacheIDB(key: string, value: unknown): void {
  openDB()
    .then(
      db =>
        new Promise<void>(resolve => {
          const tx = db.transaction('cache', 'readwrite');
          tx.objectStore('cache').put({ v: value, t: Date.now() }, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        }),
    )
    .catch(() => {});
}

export async function readCacheAsync<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    return await new Promise<T | null>(resolve => {
      const tx = db.transaction('cache', 'readonly');
      const req = tx.objectStore('cache').get(fullKey(key));
      req.onsuccess = () => resolve(req.result ? (req.result.v as T) : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export function clearCache(prefix = ''): void {
  if (typeof window === 'undefined') return;
  const base = prefix ? fullKey(prefix) : PREFIX;
  for (const k of Array.from(memory.keys())) {
    if (k.startsWith(base)) memory.delete(k);
  }
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(base)) toRemove.push(key);
    }
    toRemove.forEach(k => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }

  openDB()
    .then(db => new Promise<void>(resolve => {
      const tx = db.transaction('cache', 'readwrite');
      const store = tx.objectStore('cache');
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        if (String(cursor.primaryKey).startsWith(base)) cursor.delete();
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    }))
    .catch(() => {});
}

export function watchCacheInvalidation(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: StorageEvent) => {
    if (event.key === 'qpos:account:invalidated' || event.key === 'qpos:signout') listener();
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}