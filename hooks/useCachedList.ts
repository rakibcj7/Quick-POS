'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readCache, readCacheAsync, writeCache } from '@/lib/clientCache';

type CachedList<T> = {
  data: T;
  setData: React.Dispatch<React.SetStateAction<T>>;
  refreshing: boolean;
  refresh: () => Promise<void>;
};

/**
 * Stale-while-revalidate list cache.
 * - Seeds state from localStorage (instant paint on reload / revisit).
 * - Revalidates in the background on mount and on window focus.
 * - Persists every successful result so the next visit paints instantly.
 */
export function useCachedList<T>(key: string, initialData: T, fetcher: () => Promise<T>): CachedList<T> {
  const [data, setData] = useState<T>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const keyRef = useRef(key);
  keyRef.current = key;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const fresh = await fetcherRef.current();
      if (!alive.current) return;
      setData(fresh);
      writeCache(keyRef.current, fresh);
    } catch {
      // silent: keep showing cached data
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    // Seed cache so the next visit paints instantly even if the network is slow.
    writeCache(keyRef.current, data);
    // Hydrate from the durable cache (localStorage first, then IndexedDB).
    const local = readCache<T>(keyRef.current);
    if (local) setData(local);
    readCacheAsync<T>(keyRef.current).then(cached => {
      if (cached && alive.current) {
        setData(cached);
        writeCache(keyRef.current, cached);
      }
    });
    refresh();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      alive.current = false;
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  return { data, setData, refreshing, refresh };
}

type CachedQuery<T> = {
  data: T | null;
  loading: boolean;
  hydrated: boolean;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
  refresh: () => Promise<void>;
};

/**
 * Generic stale-while-revalidate cache for a single query result.
 * - Seeds from localStorage/IndexedDB (instant offline paint).
 * - Fetches fresh on mount and on window focus.
 *
 * `hydrated` is false on the server and on the first client render, then flips
 * to true after mount. Consumers should render their loading state until
 * `hydrated` is true so the server HTML and first client render match (avoids
 * hydration mismatches when cached data is present).
 */
export function useCachedQuery<T>(key: string, fetcher: () => Promise<T>): CachedQuery<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const alive = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const keyRef = useRef(key);
  keyRef.current = key;

  const refresh = useCallback(async () => {
    try {
      const fresh = await fetcherRef.current();
      if (!alive.current) return;
      setData(fresh);
      writeCache(keyRef.current, fresh);
    } catch {
      // keep cached data on failure (offline)
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    setHydrated(true);
    const local = readCache<T>(keyRef.current);
    if (local) {
      setData(local);
      setLoading(false);
    }
    readCacheAsync<T>(keyRef.current).then(cached => {
      if (cached && alive.current) {
        setData(cached);
        writeCache(keyRef.current, cached);
        setLoading(false);
      }
    });
    refresh();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      alive.current = false;
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  return { data, loading, hydrated, setData, refresh };
}