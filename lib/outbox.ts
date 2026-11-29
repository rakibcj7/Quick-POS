'use client';

import { createClient } from '@/utils/supabase/client';
import { checkDevice } from '@/lib/device';

const KEY = 'qpos:outbox:v1';
const MAX_RETRIES = 5;

export type OutboxOp = {
  id: string;
  type: string;
  payload: any;
  created_at: number;
  retries: number;
};

type Listener = (ops: OutboxOp[]) => void;
const listeners = new Set<Listener>();
let memory: OutboxOp[] | null = null;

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
  return memory!;
}

function write(ops: OutboxOp[]) {
  memory = ops;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ops));
  } catch {
    // ignore quota errors
  }
}

export function getOps(): OutboxOp[] {
  return read().slice();
}

export function pendingCount(): number {
  return read().length;
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function enqueue(type: string, payload: any): OutboxOp {
  const op: OutboxOp = {
    id: newId(),
    type,
    payload,
    created_at: Date.now(),
    retries: 0,
  };
  const ops = read();
  ops.push(op);
  write(ops);
  emit();
  return op;
}

export function remove(id: string) {
  write(read().filter(o => o.id !== id));
  emit();
}

export function clear() {
  write([]);
  emit();
}

export function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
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
        enqueue(type, payload);
        return { queued: true };
      }
      throw res.error;
    }
    return { queued: false, data: res.data };
  } catch (e) {
    if (isNetworkError(e)) {
      enqueue(type, payload);
      return { queued: true };
    }
    throw e;
  }
}

async function replay(op: OutboxOp, supabase: any): Promise<void> {
  const p = op.payload || {};
  switch (op.type) {
    case 'sale': {
      const { error } = await supabase.from('sales').upsert(p.sale, { onConflict: 'id' });
      if (error) throw error;
      if (p.items?.length) {
        const { error: e2 } = await supabase.from('sale_items').upsert(p.items, { onConflict: 'id' });
        if (e2) throw e2;
      }
      if (p.payment) {
        const { error: e3 } = await supabase.from('payments').upsert(p.payment, { onConflict: 'id' });
        if (e3) throw e3;
      }
      for (const s of p.stock || []) {
        const { error: e4 } = await supabase.from('products').update({ stock_qty: s.qty }).eq('id', s.id);
        if (e4) throw e4;
      }
      if (p.due) {
        const { error: e5 } = await supabase
          .from('customers')
          .update({ balance_due: p.due.balance, updated_at: new Date().toISOString() })
          .eq('id', p.due.customerId);
        if (e5) throw e5;
      }
      return;
    }
    case 'product.insert': {
      const { error } = await supabase.from('products').insert(p.product);
      if (error) throw error;
      return;
    }
    case 'product.update': {
      const { error } = await supabase.from('products').update(p.changes).eq('id', p.id);
      if (error) throw error;
      return;
    }
    case 'customer.insert': {
      const { error } = await supabase.from('customers').insert(p.customer);
      if (error) throw error;
      return;
    }
    case 'supplier.insert': {
      const { error } = await supabase.from('suppliers').insert(p.supplier);
      if (error) throw error;
      return;
    }
    case 'supplier.payment': {
      const { error } = await supabase.from('supplier_payments').insert(p.payment);
      if (error) throw error;
      const { error: e2 } = await supabase
        .from('suppliers')
        .update({ balance_due: p.newBalance, updated_at: new Date().toISOString() })
        .eq('id', p.supplierId);
      if (e2) throw e2;
      return;
    }
    case 'repayment': {
      const { error } = await supabase.from('repayments').insert(p.repayment);
      if (error) throw error;
      const { error: e2 } = await supabase
        .from('customers')
        .update({ balance_due: p.newBalance, updated_at: new Date().toISOString() })
        .eq('id', p.customerId);
      if (e2) throw e2;
      return;
    }
    default:
      return;
  }
}

let flushing: Promise<{ ok: number; failed: number; blocked?: boolean }> | null = null;

export function flush(): Promise<{ ok: number; failed: number; blocked?: boolean }> {
  if (flushing) return flushing;
  flushing = (async () => {
    const supabase = createClient();
    // Block pushes from a device that is no longer the active session.
    if (!(await checkDevice())) {
      return { ok: 0, failed: 0, blocked: true };
    }
    let ok = 0;
    let failed = 0;
    const ops = getOps();
    for (const op of ops) {
      try {
        await replay(op, supabase);
        remove(op.id);
        ok++;
      } catch {
        op.retries++;
        if (op.retries >= MAX_RETRIES) {
          // keep but stop retrying aggressively; leave for manual review
        }
        failed++;
      }
    }
    // persist incremented retries
    write(getOps());
    emit();
    return { ok, failed };
  })();
  flushing.then(() => {
    flushing = null;
  });
  return flushing;
}