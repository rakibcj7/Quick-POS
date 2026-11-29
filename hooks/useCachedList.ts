'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readCache, writeCache } from '@/lib/clientCache';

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
  const [data, setData] = useState<T>(() => readCache<T>(key) ?? initialData);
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