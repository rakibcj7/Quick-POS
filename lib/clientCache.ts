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
}

export function clearCache(prefix = ''): void {
  if (typeof window === 'undefined') return;
  const base = fullKey(prefix);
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
}