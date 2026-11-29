import { createClient } from '@/utils/supabase/server';
import AppShell from '@/components/AppShell';
import RepayButton from '@/components/RepayButton';
import Link from 'next/link';

type Customer = { id: string; name: string; phone: string; balance_due: number; shop_id: string };
type Sale = { id: string; customer_name: string; total_amount: number; amount_given: number; change_due: number; item_count: number; payment_status: string; created_at: string };
type SaleItem = { id: string; sale_id: string; name: string; quantity: number; price: number; line_total: number; remark?: string };
type Repayment = { id: string; amount: number; remark: string | null; created_at: string };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: customer } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
  if (!customer) {
    return (
      <AppShell title="Customer" subtitle="Not found" back="/customers">
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg text-center py-12 text-on-surface-variant">
          Customer not found.
        </div>
      </AppShell>
    );
  }

  const { data: sales } = await supabase
    .from('sales')
    .select('*')
    .eq('customer_id', id)
    .order('created_at', { ascending: false }) as { data: Sale[] | null; error: any };

  const { data: items } = await supabase
    .from('sale_items')
    .select('*')
    .in(
      'sale_id',
      (sales || []).map(s => s.id)
    ) as { data: SaleItem[] | null; error: any };

  const linesBySale = new Map<string, SaleItem[]>();
  (items || []).forEach(it => {
    const arr = linesBySale.get(it.sale_id) ?? [];
    arr.push(it);
    linesBySale.set(it.sale_id, arr);
  });

  const list = (sales || []).map(s => ({ ...s, items: linesBySale.get(s.id) ?? [] }));

  const grandDue = Number(customer.balance_due || 0);

  const { data: repayments } = await supabase
    .from('repayments')
    .select('*')
    .eq('customer_id', id)
    .order('created_at', { ascending: false }) as { data: Repayment[] | null; error: any };
  const repaymentList = repayments || [];

  const byDate = new Map<string, typeof list>();
  list.forEach(s => {
    const key = dayKey(new Date(s.created_at));
    const arr = byDate.get(key) ?? [];
    arr.push(s);
    byDate.set(key, arr);
  });

  return (
    <AppShell title={customer.name} subtitle="Account details" back="/customers">
      <div className="flex flex-col gap-gutter-lg">
        {/* Customer header */}
        <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-headline-lg text-on-surface">{customer.name}</h1>
              {(customer.phone || '') && (
                <p className="font-body text-body-sm text-on-surface-variant">{customer.phone}</p>
              )}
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
          <div className="mt-gutter-lg border-t border-outline-variant/50 pt-gutter-lg">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant block">Grand due</span>
              <span className={`font-headline text-headline-md tabular-nums ${grandDue > 0 ? 'text-error' : 'text-accent'}`}>{money(grandDue)}</span>
            </div>
          </div>
        </section>

        {/* Repayments */}
        {repaymentList.length > 0 && (
          <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-on-surface">Repayments</h2>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {repaymentList.map(r => {
                const d = new Date(r.created_at);
                return (
                  <article key={r.id} className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs min-w-0">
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

        {/* Transactions grouped by date */}
        {list.length === 0 ? (
          <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg text-center py-16 text-on-surface-variant">
            <p className="font-body text-body-md">No transactions yet.</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">Start a new sale to begin tracking this customer&apos;s account.</p>
          </section>
        ) : (
          <section className="flex flex-col gap-gutter-md" aria-label="Customer transactions">
            {[...byDate.entries()].map(([date, daySales]) => (
              <section key={date} className="flex flex-col gap-gutter-sm">
                <h2 className="font-label text-label-lg text-on-surface-variant uppercase tracking-wider">{date}</h2>
                <div className="flex flex-col gap-gutter-sm">
                  {daySales.map(s => {
                    const paid = s.payment_status === 'paid';
                    const due = Math.max(0, Number(s.total_amount || 0) - Number(s.amount_given || 0));
                    return (
                      <article key={s.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <div className="flex items-center gap-gutter-sm">
                            <span className={`font-body text-body-md ${paid ? 'text-accent' : 'text-error'}`}>
                              {paid ? 'Paid' : 'Due'}
                            </span>
                            <span className="font-mono text-body-sm text-on-surface-variant">
                              #{s.id.slice(0, 4).toUpperCase()}
                            </span>
                          </div>
                          <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                            {money(Number(s.total_amount || 0))}
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs border-t border-outline-variant/50 pt-gutter-sm">
                          {s.items.map(l => (
                            <div key={l.id} className="flex items-start justify-between gap-gutter-sm text-sm">
                              <span className="font-body text-body-sm text-on-surface truncate">{l.name || 'Item'}</span>
                              {l.remark && (
                                <span className="font-body text-body-xs text-on-surface-variant italic block mt-[-1px]">{l.remark}</span>
                              )}
                              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                                {l.quantity} × {money(Number(l.price || 0))}
                              </span>
                              <span className="font-mono text-mono-sm text-on-surface tabular-nums shrink-0">
                                {money(Number(l.line_total || 0))}
                              </span>
                            </div>
                          ))}
                        </div>
                        {Number(s.amount_given || 0) > 0 && (
                          <div className="flex items-center justify-between gap-gutter-sm border-t border-outline-variant/50 pt-gutter-sm">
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
                          <div className="flex items-center justify-between gap-gutter-sm border-t border-outline-variant/50 pt-gutter-sm">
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
    </AppShell>
  );
}
