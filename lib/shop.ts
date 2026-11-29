'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { readCache, writeCache } from '@/lib/clientCache';

const KEY = 'shop:current';

export type Shop = { id: string; name: string };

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

/**
 * Resolve the current shop (id + name) without requiring a server round-trip.
 * Order: localStorage (instant) -> client cache -> Supabase (online refresh).
 * Works offline: returns the last known shop immediately.
 */
export function useShop(): { shop: Shop | null; loading: boolean } {
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const local = readLocal();
    if (local) {
      setShop(local);
      setLoading(false);
    }
    const cached = readCache<Shop>(KEY);
    if (cached && !local) {
      setShop(cached);
      setLoading(false);
    }

    const load = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          if (active) setLoading(false);
          return;
        }
        const { data } = await supabase
          .from('shops')
          .select('id, name')
          .eq('owner_id', user.id)
          .maybeSingle();
        if (data && active) {
          const s = data as Shop;
          setShop(s);
          writeLocal(s);
          writeCache(KEY, s);
        }
      } catch {
        // offline: keep whatever we have
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return { shop, loading };
}

export function cacheShop(shop: Shop) {
  writeLocal(shop);
  writeCache(KEY, shop);
}