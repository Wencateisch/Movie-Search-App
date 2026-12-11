/**
 * Two-tier response cache: fast in-memory map + a size-bounded localStorage
 * layer so the library feels instant after the first visit (and works offline
 * for anything already opened).
 */

const PREFIX = 'moviesearch.cache.v1:';
const MAX_BYTES = 3_400_000;
const MAX_ENTRIES = 90;

interface Entry<T> {
  /** expiry timestamp */
  e: number;
  /** last touched timestamp (LRU) */
  t: number;
  /** payload */
  d: T;
}

const memory = new Map<string, Entry<unknown>>();
let bytesInUse: number | null = null;

function safeParse<T>(raw: string | null): Entry<T> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Entry<T>;
    if (!parsed || typeof parsed.e !== 'number' || !('d' in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readLocal<T>(key: string): Entry<T> | null {
  try {
    return safeParse<T>(localStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

function measureLocalBytes(): number {
  if (bytesInUse !== null) return bytesInUse;
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) {
        total += key.length + (localStorage.getItem(key)?.length ?? 0);
      }
    }
  } catch {
    /* storage blocked */
  }
  bytesInUse = total;
  return total;
}

function pruneLocal() {
  try {
    const entries: Array<{ key: string; t: number; size: number }> = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(PREFIX)) continue;
      const entry = safeParse(localStorage.getItem(key));
      entries.push({
        key,
        t: entry?.t ?? 0,
        size: key.length + (localStorage.getItem(key)?.length ?? 0),
      });
    }
    if (entries.length <= MAX_ENTRIES && measureLocalBytes() <= MAX_BYTES) return;
    entries.sort((a, b) => a.t - b.t);
    let overflow = entries.length - MAX_ENTRIES;
    for (const entry of entries) {
      const quotaExceeded = measureLocalBytes() > MAX_BYTES;
      if (overflow <= 0 && !quotaExceeded) break;
      localStorage.removeItem(entry.key);
      overflow -= 1;
      bytesInUse = Math.max(0, measureLocalBytes() - entry.size);
    }
  } catch {
    /* ignore */
  }
}

export function cacheGet<T>(key: string, allowStale = false): T | undefined {
  const now = Date.now();
  const hot = memory.get(key) as Entry<T> | undefined;
  if (hot && (allowStale || hot.e > now)) return hot.d;

  const cold = readLocal<T>(key);
  if (!cold) return undefined;
  if (!allowStale && cold.e <= now) return undefined;
  memory.set(key, cold);
  return cold.d;
}

export function cacheSet<T>(key: string, data: T, ttlMs: number) {
  const entry: Entry<T> = { e: Date.now() + ttlMs, t: Date.now(), d: data };
  memory.set(key, entry);
  if (ttlMs <= 0) return;
  try {
    if (measureLocalBytes() > MAX_BYTES) pruneLocal();
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
    bytesInUse = null;
    pruneLocal();
  } catch {
    try {
      // Out of quota: drop the cache (never user data) and keep working.
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith(PREFIX)) keys.push(key);
      }
      keys.forEach((key) => localStorage.removeItem(key));
      bytesInUse = 0;
    } catch {
      /* ignore */
    }
  }
}

export function cacheDeletePrefix(prefix: string) {
  for (const key of [...memory.keys()]) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX + prefix)) doomed.push(key);
    }
    doomed.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}

export function cacheStats() {
  let entries = 0;
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(PREFIX)) continue;
      entries += 1;
      bytes += key.length + (localStorage.getItem(key)?.length ?? 0);
    }
  } catch {
    /* ignore */
  }
  return { entries, bytes };
}

export function cacheClear() {
  memory.clear();
  bytesInUse = 0;
  const doomed: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) doomed.push(key);
    }
    doomed.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}
