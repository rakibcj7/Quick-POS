import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Send, Check, Users } from 'lucide-react';
import AppShell from '@/components/AppShell';

type Sale = { id: string; customer_id: string | null; customer_name: string; total_amount: number; amount_given: number; change_due: number; item_count: number; payment_status: string; created_at: string };
type SaleItem = { id: string; name: string; quantity: number; price: number; line_total: number; remark?: string };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id, name, phone, address').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { data: sale } = await supabase
    .from('sales')
    .select('*')
    .eq('id', id)
    .eq('shop_id', shop.id)
    .maybeSingle() as { data: Sale | null; error: any };

  if (!sale) redirect('/sales');

  const { data: items } = await supabase
    .from('sale_items')
    .select('*')
    .eq('sale_id', sale.id) as { data: SaleItem[] | null; error: any };

  const lines = items || [];
  const subtotal = lines.reduce((s, l) => s + Number(l.line_total || 0), 0);
  const discount = Math.max(0, subtotal - Number(sale.total_amount || 0));
  const paid = sale.payment_status === 'paid';
  const total = Number(sale.total_amount || 0);
  const amountGiven = Number(sale.amount_given || 0);
  const dueRemaining = Math.max(0, total - amountGiven);
  const when = new Date(sale.created_at);

  return (
    <AppShell title={`Receipt #${sale.id.slice(0, 4).toUpperCase()}`} subtitle={shop.name} back="/sales">
      <div className="max-w-md w-full mx-auto flex flex-col gap-gutter-lg">
        <article className="bg-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
          {/* Shop header */}
          <header className="text-center flex flex-col gap-gutter-xs pb-gutter-lg border-b border-dashed border-outline">
            <div className="flex items-center justify-center gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface">{shop.name}</span>
              <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                {paid ? 'Paid' : 'Due'}
              </span>
            </div>
            {(shop.address || shop.phone) && (
              <p className="font-body text-body-sm text-on-surface-variant">
                {[shop.address, shop.phone].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="font-mono text-body-sm text-on-surface-variant tabular-nums mt-gutter-xs">
              {when.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </p>
          </header>

          {/* Customer name — center of receipt */}
          <h1 className="font-headline text-headline-lg text-on-surface text-center">{sale.customer_name || 'Walk-in Customer'}</h1>

          {/* Line items */}
          <div className="flex flex-col gap-gutter-md">
            {lines.length === 0 ? (
              <p className="text-center text-on-surface-variant font-body text-body-md">No line items recorded.</p>
            ) : (
              lines.map(l => (
                <div key={l.id} className="flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-on-surface truncate">{l.name || 'Item'}</p>
                    {l.remark && (
                      <p className="font-body text-body-sm text-on-surface-variant italic" style={{ fontSize: '0.875rem' }}>
                        "{l.remark}"
                      </p>
                    )}
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {l.quantity} × {money(Number(l.price || 0))}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{money(Number(l.line_total || 0))}</span>
                </div>
              ))
            )}
          </div>

          {/* Totals */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-dashed border-outline">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">{money(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface-variant">Discount</span>
                <span className="font-mono text-mono-md text-on-accent-container tabular-nums">- {money(discount)}</span>
              </div>
            )}
            {Number(sale.amount_given || 0) > 0 && (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface-variant">Amount given</span>
                <span className="font-mono text-mono-md text-on-surface tabular-nums">{money(Number(sale.amount_given || 0))}</span>
              </div>
            )}
            {Number(sale.change_due || 0) > 0 && (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-accent-container">Change to return</span>
                <span className="font-mono text-mono-md text-on-accent-container tabular-nums">{money(Number(sale.change_due || 0))}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <span className="font-headline text-title-md text-on-surface">{paid ? 'Total paid' : 'Total due'}</span>
              <span className="font-headline text-headline-md text-primary tabular-nums">{money(paid ? total : dueRemaining)}</span>
            </div>
          </div>
        </article>

        {/* Actions */}
        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-surface-container-low text-on-surface-variant border border-outline-variant cursor-not-allowed font-label text-label-lg"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send to customer</span>
          </button>
          <Link
            href="/sales"
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Complete</span>
          </Link>
          {sale.customer_id && (
            <Link
              href={`/customers/${sale.customer_id}`}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>View customer</span>
            </Link>
          )}
        </div>
      </div>
    </AppShell>
  );
}