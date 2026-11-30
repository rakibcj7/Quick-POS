'use client';

import Link from 'next/link';
import { Send, Check, Users } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useApp } from '@/components/AppProviders';

type Shop = { id: string; name: string; address: string; phone: string };
type Sale = { id: string; shop_id: string; customer_id: string | null; customer_name: string; total_amount: number; amount_given: number; change_due: number; item_count: number; payment_status: string; created_at: string };
type SaleItem = { id: string; name: string; quantity: number; price: number; line_total: number; remark?: string | null };
type Receipt = { shop: Shop; sale: Sale; lines: SaleItem[] };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

async function fetchReceipt(id: string): Promise<Receipt | null> {
  const supabase = createClient();
  const { data: sale } = await supabase.from('sales').select('*').eq('id', id).maybeSingle();
  if (!sale) return null;
  const { data: shop } = await supabase.from('shops').select('id, name, address, phone').eq('id', (sale as Sale).shop_id ?? '').maybeSingle();
  const { data: items } = await supabase.from('sale_items').select('*').eq('sale_id', id);
  const lines = (items as SaleItem[] | null) ?? [];
  return { shop: (shop as Shop) || { id: '', name: 'Shop', address: '', phone: '' }, sale: sale as Sale, lines };
}

export default function SaleReceiptView({ id, back = '/sales' }: { id: string; back?: string }) {
  const { t } = useApp();
  const { data, loading, hydrated } = useCachedQuery<Receipt | null>(`sale:${id}`, () => fetchReceipt(id));

  if (!hydrated || (loading && !data)) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('receipt.loading')}</div>;
  }
  if (!data) {
    return (
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        {t('receipt.notFound')}
        <div className="mt-gutter-md">
          <Link href={back} className="text-primary font-label text-label-md">{t('receipt.goBack')}</Link>
        </div>
      </div>
    );
  }

  const { shop, sale, lines } = data;
  const subtotal = lines.reduce((s, l) => s + Number(l.line_total || 0), 0);
  const discount = Math.max(0, subtotal - Number(sale.total_amount || 0));
  const paid = sale.payment_status === 'paid';
  const total = Number(sale.total_amount || 0);
  const amountGiven = Number(sale.amount_given || 0);
  const dueRemaining = Math.max(0, total - amountGiven);
  const when = new Date(sale.created_at);

  return (
    <div className="max-w-md w-full mx-auto flex flex-col gap-gutter-lg">
      <article className="bg-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="text-center flex flex-col gap-gutter-xs pb-gutter-lg border-b border-dashed border-outline">
          <div className="flex items-center justify-center gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface">{shop.name}</span>
            <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
              {paid ? t('common.paid') : t('common.due')}
            </span>
          </div>
          {(shop.address || shop.phone) && (
            <p className="font-body text-body-sm text-on-surface-variant">{[shop.address, shop.phone].filter(Boolean).join(' · ')}</p>
          )}
          <p className="font-mono text-body-sm text-on-surface-variant tabular-nums mt-gutter-xs">
            {when.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </p>
        </header>

        <h1 className="font-headline text-headline-lg text-on-surface text-center">{sale.customer_name || t('dashboard.walkIn')}</h1>

        <div className="flex flex-col gap-gutter-md">
          {lines.length === 0 ? (
            <p className="text-center text-on-surface-variant font-body text-body-md">{t('receipt.noLineItems')}</p>
          ) : (
            lines.map(l => (
              <div key={l.id} className="flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-body text-body-md text-on-surface truncate">{l.name || t('receipt.item')}</p>
                  <p className="font-body text-body-sm text-on-surface-variant tabular-nums">{l.quantity} × {money(Number(l.price || 0))}</p>
                  {l.remark && <p className="font-body text-body-sm text-warning mt-gutter-xs">{l.remark}</p>}
                </div>
                <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{money(Number(l.line_total || 0))}</span>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-dashed border-outline">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">{t('common.subtotal')}</span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">{money(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-variant">{t('common.discount')}</span>
              <span className="font-mono text-mono-md text-on-accent-container tabular-nums">- {money(discount)}</span>
            </div>
          )}
          {amountGiven > 0 && (
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-variant">{t('customers.amountGiven')}</span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">{money(amountGiven)}</span>
            </div>
          )}
          {Number(sale.change_due || 0) > 0 && (
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-accent-container">{t('customers.change')}</span>
              <span className="font-mono text-mono-md text-on-accent-container tabular-nums">{money(Number(sale.change_due || 0))}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <span className="font-headline text-title-md text-on-surface">{paid ? t('customers.totalPaid') : t('customers.totalDue')}</span>
            <span className="font-headline text-headline-md text-primary tabular-nums">{money(paid ? total : dueRemaining)}</span>
          </div>
        </div>
      </article>

      <div className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-surface-container-low text-on-surface-variant border border-outline-variant cursor-not-allowed font-label text-label-lg"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{t('receipt.sendCustomer')}</span>
        </button>
        <Link
          href={back}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{t('common.complete')}</span>
        </Link>
        {sale.customer_id && (
          <Link
            href={`/customers/${sale.customer_id}`}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>{t('receipt.viewCustomer')}</span>
          </Link>
        )}
      </div>
    </div>
  );
}