'use client';

import { createClient } from '@/utils/supabase/client';
import { checkDevice } from '@/lib/device';

const KEY = 'qpos:outbox:v1';
const DB_NAME = 'qpos';
const DB_STORE = 'outbox';
const CHANNEL = 'qpos-outbox';
export const MAX_RETRIES = 5;

export type OutboxOp = {
  id: string;
  type: string;
  payload: any;
  created_at: number;
  retries: number;
  quarantined?: boolean;
  last_error?: string;
  updated_at?: number;
};

type Listener = (ops: OutboxOp[]) => void;
const listeners = new Set<Listener>();
let memory: OutboxOp[] | null = null;
let broadcast: BroadcastChannel | null = null;

function openOutboxDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIDB(): Promise<OutboxOp[] | null> {
  try {
    const db = await openOutboxDB();
    return await new Promise<OutboxOp[]>(resolve => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OutboxOp[]).sort((a, b) => a.created_at - b.created_at));
      req.onerror = () => resolve([]);
    });
  } catch {
    return null;
  }
}

async function writeIDB(ops: OutboxOp[]): Promise<boolean> {
  try {
    const db = await openOutboxDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      store.clear();
      ops.forEach(op => store.put(op));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

function emit() {
  const ops = getOps();
  listeners.forEach(l => l(ops));
}

function read(): OutboxOp[] {
  if (memory) return memory;
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    memory = raw ? (JSON.parse(raw) as OutboxOp[]) : [];
  } catch {
    memory = [];
  }
  void hydrate();
  return memory;
}

async function hydrate(): Promise<void> {
  if (typeof window === 'undefined') return;
  const idb = await readIDB();
  if (idb !== null) {
    memory = idb;
  } else {
    try {
      const raw = window.localStorage.getItem(KEY);
      memory = raw ? (JSON.parse(raw) as OutboxOp[]) : [];
    } catch {
      memory = [];
    }
  }
  emit();
}

async function write(ops: OutboxOp[]): Promise<void> {
  memory = ops;
  const idbOk = await writeIDB(ops);
  let localOk = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(ops));
      localOk = true;
    } catch {
      localOk = false;
    }
  }
  if (!idbOk && !localOk) throw new Error('Could not durably save this change. Storage is unavailable or full.');
  broadcast?.postMessage({ type: 'changed' });
  emit();
}

export function getOps(): OutboxOp[] {
  return (read()).slice();
}

export function pendingCount(): number {
  return read().filter(op => !op.quarantined).length;
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  if (typeof window !== 'undefined' && !broadcast && 'BroadcastChannel' in window) {
    broadcast = new BroadcastChannel(CHANNEL);
    broadcast.onmessage = () => { void hydrate(); };
  }
  void hydrate();
  return () => listeners.delete(l);
}

export async function enqueue(type: string, payload: any): Promise<OutboxOp> {
  const op: OutboxOp = {
    id: newId(),
    type,
    payload,
    created_at: Date.now(),
    retries: 0,
    updated_at: Date.now(),
  };
  const ops = read();
  ops.push(op);
  await write(ops);
  return op;
}

export async function remove(id: string): Promise<void> {
  await write(read().filter(o => o.id !== id));
}

export function clear() {
  write([]);
  emit();
}

export function discard(id: string) {
  remove(id);
}

export function retry(id: string) {
  const ops = read().map(op => op.id === id ? { ...op, retries: 0 } : op);
  write(ops);
  emit();
}

export function quarantinedCount(): number {
  return read().filter(op => op.retries >= MAX_RETRIES).length;
}

export function isNetworkError(err: any): boolean {
  if (!err) return false;
  const msg = String(err?.message || err?.error?.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('econnrefused') ||
    msg.includes('fetch') ||
    err?.name === 'TypeError'
  );
}

/**
 * Run an online Supabase operation. On network failure the op is queued
 * locally instead of surfacing an error, so the UI stays usable offline.
 */
export async function persist<T = any>(
  type: string,
  payload: any,
  run: () => Promise<{ data?: T; error: any }>,
): Promise<{ queued: boolean; data?: T }> {
  try {
    const res = await run();
    if (res?.error) {
      if (isNetworkError(res.error)) {
        await enqueue(type, payload);
        return { queued: true };
      }
      throw res.error;
    }
    return { queued: false, data: res.data };
  } catch (e) {
    if (isNetworkError(e)) {
      await enqueue(type, payload);
      return { queued: true };
    }
    throw e;
  }
}

async function replay(op: OutboxOp, supabase: any): Promise<void> {
  const p = op.payload || {};
  switch (op.type) {
    case 'sale': {
      const { error } = await supabase.rpc('replay_sale', {
        p_op_id: op.id,
        p_shop_id: p.sale.shop_id,
        p_sale: p.sale,
        p_items: p.items || [],
        p_payment: p.payment,
        p_stock: p.stock || [],
        p_customer_id: p.due?.customerId || null,
        p_customer_delta: p.due?.balanceDelta || 0,
      });
      if (error) throw error;
      return;
    }
    case 'product.insert': {
      const { error } = await supabase.from('products').upsert(p.product, { onConflict: 'id' });
      if (error) throw error;
      return;
    }
    case 'product.update': {
      const { error } = await supabase.from('products').update(p.changes).eq('id', p.id);
      if (error) throw error;
      return;
    }
    case 'customer.insert': {
      const { error } = await supabase.from('customers').upsert(p.customer, { onConflict: 'id' });
      if (error) throw error;
      return;
    }
    case 'customer.previous_due': {
      const { error } = await supabase.rpc('replay_customer_previous_due', {
        p_op_id: op.id,
        p_customer_id: p.customerId,
        p_shop_id: p.shopId,
        p_amount: p.amount,
      });
      if (error) throw error;
      return;
    }
    case 'supplier.insert': {
      const { error } = await supabase.rpc('replay_supplier_insert', {
        p_op_id: op.id,
        p_supplier: p.supplier,
        p_payment: p.payment,
      });
      if (error) throw error;
      return;
    }
    case 'supplier.payment': {
      const { error } = await supabase.rpc('replay_supplier_payment', {
        p_op_id: op.id,
        p_payment: p.payment,
        p_supplier_id: p.supplierId,
        p_balance_delta: -(p.balanceDelta ?? p.amount ?? 0),
      });
      if (error) throw error;
      return;
    }
    case 'repayment': {
      const { error } = await supabase.rpc('replay_repayment', {
        p_op_id: op.id,
        p_repayment: p.repayment,
        p_customer_id: p.customerId,
        p_balance_delta: -(p.balanceDelta ?? p.amount ?? 0),
      });
      if (error) throw error;
      return;
    }
    case 'expense.insert': {
      const { error } = await supabase.from('expenses').upsert(p.expense, { onConflict: 'id' });
      if (error) throw error;
      return;
    }
    case 'expense.update': {
      const { error } = await supabase.from('expenses').update(p.changes).eq('id', p.id);
      if (error) throw error;
      return;
    }
    case 'shop.insert': {
      const { error } = await supabase.from('shops').upsert(p.shop, { onConflict: 'id' });
      if (error) throw error;
      if (p.ownerName) {
        const { error: profileError } = await supabase.auth.updateUser({ data: { name: p.ownerName } });
        if (profileError) throw profileError;
      }
      return;
    }
    case 'shop.update': {
      const { error } = await supabase.from('shops').update(p.changes).eq('id', p.id);
      if (error) throw error;
      return;
    }
    default:
      return;
  }
}

export function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

let flushing: Promise<{ ok: number; failed: number; blocked?: boolean }> | null = null;

export function flush(): Promise<{ ok: number; failed: number; blocked?: boolean }> {
  if (flushing) return flushing;
  flushing = (async () => {
    const supabase = createClient();
    if (!(await checkDevice())) return { ok: 0, failed: 0, blocked: true };

    let ok = 0;
    let failed = 0;
    const ops = getOps();
    for (const op of ops) {
      if (op.quarantined || op.retries >= MAX_RETRIES) continue;
      try {
        await replay(op, supabase);
        await remove(op.id);
        ok++;
      } catch (error: any) {
        op.retries++;
        op.updated_at = Date.now();
        op.last_error = String(error?.message || error || 'Sync failed');
        if (op.retries >= MAX_RETRIES) op.quarantined = true;
        failed++;
      }
    }
    await write(getOps());
    emit();
    return { ok, failed };
  })();
  flushing.finally(() => { flushing = null; });
  return flushing;
}