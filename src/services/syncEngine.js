import { supabase } from './supabase.js';
import storage from './storage.js';

const SYNC_ENTITIES = [
  'products',
  'customers',
  'sales',
  'sale_items',
  'payments',
  'expenses',
];

function mapToSupabase(entity, record, shopId) {
  const base = { shop_id: shopId, ...record };
  delete base.syncStatus;
  delete base.syncedAt;
  return base;
}

function mapFromSupabase(entity, record) {
  return {
    ...record,
    syncStatus: 'synced',
    syncedAt: new Date().toISOString(),
  };
}

export async function pushPendingToSupabase(shopId) {
  if (!shopId) throw new Error('No shopId');

  // Push shop first
  const shop = storage.getShop();
  if (shop && shop.syncStatus === 'pending') {
    const { error } = await supabase
      .from('shops')
      .upsert(mapToSupabase('shop', shop, shopId), { onConflict: 'id' });
    if (error) throw error;
    storage.markSynced('shop', [shop.id]);
  }

  // Push other entities
  for (const entity of SYNC_ENTITIES) {
    const pending = storage.getAll(entity).filter(r => r.syncStatus === 'pending');
    if (pending.length === 0) continue;

    const records = pending.map(r => mapToSupabase(entity, r, shopId));
    const { error } = await supabase.from(entity).upsert(records, { onConflict: 'id' });
    if (error) throw error;

    storage.markSynced(entity, pending.map(r => r.id));
  }

  return { success: true };
}

export async function pullFromSupabase(shopId) {
  if (!shopId) throw new Error('No shopId');

  // Pull shop
  const { data: shopData } = await supabase
    .from('shops')
    .select('*')
    .eq('id', shopId)
    .single();
  if (shopData) {
    storage.saveShop(mapFromSupabase('shop', shopData));
  }

  // Pull other entities
  for (const entity of SYNC_ENTITIES) {
    const { data } = await supabase
      .from(entity)
      .select('*')
      .eq('shop_id', shopId);
    if (data && data.length > 0) {
      const records = data.map(r => mapFromSupabase(entity, r));
      storage.save(entity, records);
    }
  }

  return { success: true };
}

export async function setupRealtimeSync(shopId, onChange) {
  if (!shopId) return () => {};

  const channels = SYNC_ENTITIES.map(entity =>
    supabase
      .channel(`${entity}_changes`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: entity, filter: `shop_id=eq.${shopId}` },
        (payload) => onChange(entity, payload)
      )
      .subscribe()
  );

  return () => {
    channels.forEach(ch => supabase.removeChannel(ch));
  };
}

export async function checkConnection() {
  try {
    const { error } = await supabase.from('shops').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
}

export const syncEngine = {
  pushPendingToSupabase,
  pullFromSupabase,
  setupRealtimeSync,
  checkConnection,
};

export default syncEngine;