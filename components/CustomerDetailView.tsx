'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import RepayButton from '@/components/RepayButton';

type Customer = { id: string; name: string; phone: string; balance_due: number; shop_id: string };
type Sale = { id: string; customer_name: string; total_amount: number; amount_given: number; change_due: number; item_count: number; payment_status: string; created_at: string };
type SaleItem = { id: string; sale_id: string; name: string; quantity: number; price: number; line_total: number };
type Repayment = { id: string; amount: number; remark: string | null; created_at: string };
type Detail = { customer: Customer; list: (Sale & { items: SaleItem[] })[]; repaymentList: Repayment[] };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}
function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function fetchDetail(id: string): Promise<Detail | null> {
  const supabase = createClient();
  const { data: customer } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
  if (!customer) return null;

  const { data: sales } = await supabase.from('sales').select('*').eq('customer_id', id).order('created_at', { ascending: false });
  const { data: items } = await supabase.from('sale_items').select('*').in('sale_id', (sales || []).map((s: Sale) => s.id));
  const { data: repayments } = await supabase.from('repayments').select('*').eq('customer_id', id).order('created_at', { ascending: false });

  const linesBySale = new Map<string, SaleItem[]>();
  (items || []).forEach((it: SaleItem) => {
    const arr = linesBySale.get(it.sale_id) ?? [];
    arr.push(it);
    linesBySale.set(it.sale_id, arr);
  });
  const list = ((sales || []) as Sale[]).map(s => ({ ...s, items: linesBySale.get(s.id) ?? [] }));
  return { customer: customer as Customer, list, repaymentList: (repayments || []) as Repayment[] };
}

export default function CustomerDetailView({ id }: { id: string }) {
  const { data, loading } = useCachedQuery<Detail | null>(`customer:${id}`, () => fetchDetail(id));

  const detail = data;
  const grandDue = Number(detail?.customer.balance_due || 0);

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

  if (loading && !detail) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">Loading customer…</div>;
  }

  if (!detail) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">Customer not found.</div>;
  }

  const { customer, list, repaymentList } = detail;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm mb-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">{customer.name}</h1>
            {(customer.phone || '') && <span className="font-body text-body-sm text-on-surface-variant">{customer.phone}</span>}
          </div>
          <div className="flex flex-col gap-gutter-sm shrink-0">
            <Link
              href={`/sales/new?customer=${id}`}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
            >
              New sale
            </Link>
            <RepayButton customerId={id} shopId={customer.shop_id} balanceDue={grandDue} />
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md">
          <span className="font-label text-label-sm text-on-surface-variant block mb-gutter-xs">Grand due</span>
          <span className={`font-headline text-headline-md tabular-nums ${grandDue > 0 ? 'text-error' : 'text-accent'}`}>{money(grandDue)}</span>
        </div>
      </section>

      {repaymentList.length > 0 && (
        <section className="flex flex-col gap-gutter-sm" aria-label="Repayments">
          <h2 className="font-headline text-title-lg text-on-surface">Repayments</h2>
          <div className="flex flex-col gap-gutter-sm">
            {repaymentList.map(r => {
              const d = new Date(r.created_at);
              return (
                <article key={r.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-on-surface truncate">{r.remark || 'Payment'}</p>
                    <p className="font-mono text-body-sm text-on-surface-variant tabular-nums">
                      {d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-on-accent-container tabular-nums shrink-0">{money(Number(r.amount || 0))}</span>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {list.length === 0 ? (
        <section className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">No transactions yet.</section>
      ) : (
        <section className="flex flex-col gap-gutter-md" aria-label="Customer transactions">
          {[...byDate.entries()].map(([date, daySales]) => (
            <section key={date} className="flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-variant uppercase tracking-wider">{date}</h2>
              <div className="flex flex-col gap-gutter-sm border-l border-outline-variant pl-gutter-md">
                {daySales.map(s => {
                  const paid = s.payment_status === 'paid';
                  const due = Math.max(0, Number(s.total_amount || 0) - Number(s.amount_given || 0));
                  return (
                    <article key={s.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm">
                          <span className={`font-body text-body-md ${paid ? 'text-accent' : 'text-error'}`}>{paid ? 'Paid' : 'Due'}</span>
                          <span className="font-mono text-body-sm text-on-surface-variant">#{s.id.slice(0, 4).toUpperCase()}</span>
                        </div>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{money(Number(s.total_amount || 0))}</span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        {s.items.map(l => (
                          <div key={l.id} className="flex items-start justify-between gap-gutter-sm text-sm">
                            <span className="font-body text-body-sm text-on-surface truncate">{l.name || 'Item'}</span>
                            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">{l.quantity} × {money(Number(l.price || 0))}</span>
                            <span className="font-mono text-mono-sm text-on-surface tabular-nums shrink-0">{money(Number(l.line_total || 0))}</span>
                          </div>
                        ))}
                      </div>
                      {Number(s.amount_given || 0) > 0 && (
                        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant/50">
                          <span className="font-body text-body-sm text-on-surface-variant">Amount given</span>
                          <span className="font-mono text-mono-sm text-on-surface tabular-nums">{money(Number(s.amount_given || 0))}</span>
                        </div>
                      )}
                      {Number(s.change_due || 0) > 0 && (
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-body text-body-sm text-on-surface-variant">Change to return</span>
                          <span className="font-mono text-mono-sm text-on-accent-container tabular-nums">{money(Number(s.change_due || 0))}</span>
                        </div>
                      )}
                      {due > 0 && (
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-body text-body-sm text-error">Amount due</span>
                          <span className="font-mono text-mono-sm text-error tabular-nums">{money(due)}</span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </section>
      )}
    </div>
  );
}