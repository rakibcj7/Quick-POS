'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { clearCache, readCache, writeCache } from '@/lib/clientCache';

const KEY = 'shop:current';
const ACCOUNT_KEY = 'qpos_account_id';

export type Shop = { id: string; name: string };

// Shared in-flight fetch so multiple useShop() instances on the same page
// don't each hit Supabase (getUser + shops). One network round-trip per session.
let inflight: Promise<Shop | null> | null = null;
let resolved: Shop | null = null;
let resolvedUserId: string | null = null;

function fetchShopFromCloud(): Promise<Shop | null> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return resolved;
      const previousAccount = typeof window !== 'undefined' ? window.localStorage.getItem(ACCOUNT_KEY) : null;
      if (previousAccount && previousAccount !== user.id) {
        resetShop();
      }
      resolvedUserId = user.id;
      if (typeof window !== 'undefined') window.localStorage.setItem(ACCOUNT_KEY, user.id);
      const { data, error } = await supabase
        .from('shops')
        .select('id, name')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (data) {
        resolved = data as Shop;
        writeLocal(resolved);
        writeCache(KEY, resolved);
      } else if (error) {
        return resolved ?? readLocal() ?? readCache<Shop>(KEY);
      } else if (navigator.onLine) {
        resetShop();
      }
      return resolved;
    } catch {
      return resolved;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function readLocal(): Shop | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('qpos_shop');
    return raw ? (JSON.parse(raw) as Shop) : null;
  } catch {
    return null;
  }
}

function writeLocal(shop: Shop | null) {
  if (typeof window === 'undefined') return;
  try {
    if (shop) window.localStorage.setItem('qpos_shop', JSON.stringify(shop));
  } catch {
    // ignore quota errors
  }
}

export function resetShop() {
  resolved = null;
  resolvedUserId = null;
  inflight = null;
  clearCache();
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem('qpos_shop');
  }
}

/**
 * Resolve the current shop (id + name) without requiring a server round-trip.
 * Order: shared resolved -> localStorage (instant) -> client cache -> Supabase.
 * Works offline: returns the last known shop immediately.
 */
export function useShop(): { shop: Shop | null; loading: boolean } {
  // Server and first client render both start from the shared resolved value
  // (null on server) so hydration matches; localStorage is read in the effect.
  const [shop, setShop] = useState<Shop | null>(resolved);
  const [loading, setLoading] = useState(!resolved);

  useEffect(() => {
    let active = true;
    const local = resolved ?? readLocal();
    if (local) {
      setShop(local);
      setLoading(false);
    } else {
      const cached = readCache<Shop>(KEY);
      if (cached) {
        setShop(cached);
        setLoading(false);
      }
    }

    fetchShopFromCloud().then(s => {
      if (!active) return;
      if (s) setShop(s);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { shop, loading };
}

export function cacheShop(shop: Shop) {
  resolved = shop;
  writeLocal(shop);
  writeCache(KEY, shop);
}