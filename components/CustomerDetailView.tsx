'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import RepayButton from '@/components/RepayButton';
import PreviousDueButton from '@/components/PreviousDueButton';
import { useApp } from '@/components/AppProviders';
import { readCache, writeCache } from '@/lib/clientCache';
import { getOps } from '@/lib/outbox';

type Customer = { id: string; name: string; phone: string; balance_due: number; previous_due?: number; shop_id: string };
type Sale = { id: string; customer_name: string; total_amount: number; amount_given: number; change_due: number; item_count: number; payment_status: string; created_at: string };
type SaleItem = { id: string; sale_id: string; name: string; quantity: number; price: number; line_total: number; remark?: string | null };
type Repayment = { id: string; amount: number; remark: string | null; method: string; created_at: string };
type Detail = { customer: Customer; list: (Sale & { items: SaleItem[] })[]; repaymentList: Repayment[] };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}
function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

async function fetchDetail(id: string): Promise<Detail | null> {
  const supabase = createClient();
  const { data: customer } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
  if (!customer) return null;

  const { data: sales } = await supabase.from('sales').select('*').eq('customer_id', id).order('created_at', { ascending: false });
  const { data: items } = await supabase.from('sale_items').select('*').in('sale_id', (sales || []).map((s: Sale) => s.id));
  const { data: repayments } = await supabase.from('repayments').select('*').eq('customer_id', id).order('created_at', { ascending: false });

  // Include repayments that are still queued in the outbox (offline / not yet
  // synced) so a background revalidation doesn't wipe a just-recorded payment
  // and its remark before it reaches the server.
  const serverRepayments = (repayments || []) as Repayment[];
  const seenIds = new Set(serverRepayments.map(r => r.id));
  let pendingRepayments: Repayment[] = [];
  try {
    pendingRepayments = getOps()
      .filter(op => op.type === 'repayment' && !op.quarantined && op.payload?.customerId === id && op.payload?.repayment?.id)
      .filter(op => !seenIds.has(op.payload.repayment.id))
      .map(op => ({
        id: op.payload.repayment.id,
        amount: Number(op.payload.repayment.amount || 0),
        remark: op.payload.repayment.remark ?? null,
        method: op.payload.repayment.method || 'cash',
        created_at: new Date(op.created_at).toISOString(),
      }));
  } catch {
    pendingRepayments = [];
  }

  const linesBySale = new Map<string, SaleItem[]>();
  (items || []).forEach((it: SaleItem) => {
    const arr = linesBySale.get(it.sale_id) ?? [];
    arr.push(it);
    linesBySale.set(it.sale_id, arr);
  });
  const list = ((sales || []) as Sale[]).map(s => ({ ...s, items: linesBySale.get(s.id) ?? [] }));
  const repaymentList = [...serverRepayments, ...pendingRepayments].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  return { customer: customer as Customer, list, repaymentList };
}

export default function CustomerDetailView({ id }: { id: string }) {
  const { t } = useApp();
  const { data, loading, hydrated, setData } = useCachedQuery<Detail | null>(`customer:${id}`, () => fetchDetail(id));
  const [toast, setToast] = useState<number | null>(null);
  const [dueToast, setDueToast] = useState<number | null>(null);

  const detail = data;
  const grandDue = Number(detail?.customer.balance_due || 0);

  const handleRepaid = (r: { id: string; amount: number; remark: string | null; method: string; newBalance: number }) => {
    setData(prev => {
      if (!prev) return prev;
      const next = {
        ...prev,
        customer: { ...prev.customer, balance_due: r.newBalance },
        repaymentList: [
          { id: r.id, amount: r.amount, remark: r.remark, method: r.method, created_at: new Date().toISOString() },
          ...prev.repaymentList,
        ],
      };
      writeCache(`customer:${id}`, next);
      return next;
    });

    const shopId = detail?.customer.shop_id;
    const shopKey = shopId ? `customers:${shopId}` : '';
    if (shopKey) {
      try {
        const cachedCustomers = readCache<any[]>(shopKey);
        if (cachedCustomers) {
          writeCache(shopKey, cachedCustomers.map(c => c.id === id ? { ...c, balance_due: r.newBalance } : c));
        }
      } catch {}
    }

    window.dispatchEvent(new CustomEvent('qpos:customer-repaid', {
      detail: { customerId: id, newBalance: r.newBalance, repayment: r },
    }));
    setToast(r.amount);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handlePreviousDue = (r: { amount: number; newBalance: number }) => {
    const newBalance = r.newBalance;
    setData(prev => {
      if (!prev) return prev;
      const next = { ...prev, customer: { ...prev.customer, balance_due: newBalance, previous_due: Number(prev.customer.previous_due || 0) + r.amount } };
      writeCache(`customer:${id}`, next);
      return next;
    });

    const shopId = detail?.customer.shop_id;
    const shopKey = shopId ? `customers:${shopId}` : '';
    if (shopKey) {
      try {
        const cachedCustomers = readCache<any[]>(shopKey);
        if (cachedCustomers) {
          writeCache(shopKey, cachedCustomers.map(c => c.id === id ? { ...c, balance_due: newBalance } : c));
        }
      } catch {}
    }

    window.dispatchEvent(new CustomEvent('qpos:customer-repaid', {
      detail: { customerId: id, newBalance },
    }));
    setDueToast(r.amount);
    window.setTimeout(() => setDueToast(null), 2200);
  };

  const byDate = useMemo(() => {
    const groups = new Map<string, (Sale & { items: SaleItem[] })[]>();
    (detail?.list || []).forEach(s => {
      const key = dayKey(new Date(s.created_at));
      const arr = groups.get(key) ?? [];
      arr.push(s);
      groups.set(key, arr);
    });
    return groups;
  }, [detail]);

  if (!hydrated || (loading && !detail)) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('customers.loadingDetail')}</div>;
  }
  if (!detail) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('customers.notFound')}</div>;
  }

  const { customer, list, repaymentList } = detail;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h1 className="font-headline text-headline-lg text-on-surface truncate">{customer.name}</h1>
            {customer.phone && <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{customer.phone}</span>}
          </div>
          <div className="flex flex-col gap-gutter-sm shrink-0">
            <Link
              href={`/sales/new?customer=${id}`}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
            >
              {t('nav.newSale')}
            </Link>
            <RepayButton customerId={id} shopId={customer.shop_id} balanceDue={grandDue} onRepaid={handleRepaid} />
            <PreviousDueButton customerId={id} shopId={customer.shop_id} balanceDue={grandDue} onAdded={handlePreviousDue} />
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">{t('customers.grandDue')}</span>
          <span className={`font-headline text-title-lg tabular-nums ${grandDue > 0 ? 'text-error' : 'text-accent'}`}>{money(grandDue)}</span>
        </div>
        {Number(customer.previous_due || 0) > 0 && (
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">{t('customers.previousDue')}</span>
            <span className="font-mono text-body-md text-warning tabular-nums">{money(Number(customer.previous_due))}</span>
          </div>
        )}
      </section>

      {/* Repayments */}
      {repaymentList.length > 0 && (
        <section className="flex flex-col gap-gutter-md" aria-label={t('customers.repayments')}>
          <h2 className="font-headline text-title-lg text-on-surface">{t('customers.repayments')}</h2>
          <div className="flex flex-col gap-gutter-sm">
            {repaymentList.map(r => (
              <article key={r.id} className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex items-start justify-between gap-gutter-md">
                <div className="min-w-0 flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-md text-on-surface truncate">{r.remark || t('common.payment')} · {r.method === 'bkash' ? t('common.bkash') : r.method === 'nagad' ? t('common.nagad') : r.method === 'rocket' ? t('common.rocket') : t('common.cash')}</span>
                  <span className="font-mono text-body-sm text-on-surface-variant tabular-nums">
                    {dayKey(new Date(r.created_at))} · {timeOf(r.created_at)}
                  </span>
                </div>
                <span className="font-mono text-mono-md text-on-accent-container tabular-nums shrink-0">+ {money(Number(r.amount || 0))}</span>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Transactions */}
      {list.length === 0 ? (
        <section className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('customers.noTransactions')}</section>
      ) : (
        <section className="flex flex-col gap-gutter-lg" aria-label={t('customers.transactions')}>
          {[...byDate.entries()].map(([date, daySales]) => (
            <div key={date} className="flex flex-col gap-gutter-md">
              <h2 className="font-label text-label-lg text-on-surface-variant uppercase tracking-wider px-gutter-xs">{date}</h2>
              <div className="flex flex-col gap-gutter-md">
                {daySales.map(s => {
                  const paid = s.payment_status === 'paid';
                  const due = Math.max(0, Number(s.total_amount || 0) - Number(s.amount_given || 0));
                  const receiptHref = `/sales/${s.id}?from=${encodeURIComponent(`/customers/${id}`)}`;
                  return (
                    <Link
                      key={s.id}
                      href={receiptHref}
                      aria-label={paid ? `View receipt #${s.id.slice(0, 4).toUpperCase()}` : undefined}
                      tabIndex={paid ? 0 : -1}
                      className={`bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md ${paid ? 'cursor-pointer hover:border-primary hover:shadow-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary' : 'cursor-default'}`}
                    >
                      {/* Receipt header */}
                      <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-dashed border-outline">
                        <div className="flex items-center gap-gutter-sm">
                          <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                            {paid ? t('common.paid') : t('common.due')}
                          </span>
                          <span className="font-mono text-body-sm text-on-surface-variant">#{s.id.slice(0, 4).toUpperCase()}</span>
                        </div>
                        <span className="font-mono text-body-sm text-on-surface-variant tabular-nums">{timeOf(s.created_at)}</span>
                      </div>

                      {/* Items */}
                      <div className="flex flex-col gap-gutter-sm">
                        {s.items.length === 0 ? (
                          <p className="font-body text-body-sm text-on-surface-variant">{t('customers.noItems')}</p>
                        ) : (
                          s.items.map(l => (
                            <div key={l.id} className="flex items-start justify-between gap-gutter-md">
                              <div className="min-w-0 flex flex-col">
                                <span className="font-body text-body-md text-on-surface truncate">{l.name || t('receipt.item')}</span>
                                {l.remark && (
                                  <span className="font-body text-body-sm text-warning break-words">{l.remark}</span>
                                )}
                              </div>
                              <span className="font-mono text-body-sm text-on-surface-variant tabular-nums shrink-0 w-24 text-right">{l.quantity} × {money(Number(l.price || 0))}</span>
                              <span className="font-mono text-body-sm text-on-surface tabular-nums shrink-0 w-24 text-right">{money(Number(l.line_total || 0))}</span>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Totals */}
                      <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-dashed border-outline">
                        {Number(s.amount_given || 0) > 0 && (
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-body text-body-sm text-on-surface-variant">{t('customers.amountGiven')}</span>
                            <span className="font-mono text-body-sm text-on-surface tabular-nums">{money(Number(s.amount_given || 0))}</span>
                          </div>
                        )}
                        {Number(s.change_due || 0) > 0 && (
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-body text-body-sm text-on-surface-variant">{t('customers.change')}</span>
                            <span className="font-mono text-body-sm text-on-accent-container tabular-nums">{money(Number(s.change_due || 0))}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                          <span className="font-headline text-title-md text-on-surface">{paid ? t('customers.totalPaid') : t('customers.totalDue')}</span>
                          <span className={`font-headline text-title-md tabular-nums ${paid ? 'text-on-surface' : 'text-error'}`}>{money(paid ? Number(s.total_amount || 0) : due)}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {toast !== null && (
        <div
          role="status"
          className="fixed left-1/2 bottom-24 md:bottom-8 -translate-x-1/2 z-50 inline-flex items-center gap-gutter-sm rounded-full bg-success text-on-success px-gutter-md py-gutter-sm shadow-md"
        >
          <Check className="w-3.5 h-3.5 text-on-success shrink-0" aria-hidden="true" />
          <span className="font-label text-label-md whitespace-nowrap">
            {t('repay.toastSuccess')} {money(toast)}
          </span>
        </div>
      )}

      {dueToast !== null && (
        <div
          role="status"
          className="fixed left-1/2 bottom-24 md:bottom-8 -translate-x-1/2 z-50 inline-flex items-center gap-gutter-sm rounded-full bg-success text-on-success px-gutter-md py-gutter-sm shadow-md"
        >
          <Check className="w-3.5 h-3.5 text-on-success shrink-0" aria-hidden="true" />
          <span className="font-label text-label-md whitespace-nowrap">
            {t('customers.previousDueAdded')} {money(dueToast)}
          </span>
        </div>
      )}
    </div>
  );
}