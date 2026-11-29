'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Users, Receipt, Truck } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedList } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';

type Sale = { id: string; customer_name: string; total_amount: number; amount_given: number; item_count: number; payment_status: string; created_at: string };

async function fetchSales(shopId: string): Promise<Sale[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('sales')
    .select('*')
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Sale[] | null) ?? [];
}

const LOCALE = 'en-US';
const TIME_ZONE = 'Asia/Dhaka';

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function dayKey(d: Date): string {
  return d.toLocaleDateString(LOCALE, { timeZone: TIME_ZONE });
}

function when(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (dayKey(d) === dayKey(now)) {
    return d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE });
  }
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (dayKey(d) === dayKey(y)) return 'Yesterday';
  return d.toLocaleDateString(LOCALE, { month: 'short', day: 'numeric', timeZone: TIME_ZONE });
}

export default function SalesList() {
  const { t, lang } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const { data: list } = useCachedList<Sale[]>(
    `sales:${shopId}`,
    [],
    () => fetchSales(shopId),
  );
  const [filter, setFilter] = useState<'All' | 'Paid' | 'Due'>('All');

  const todayTotal = useMemo(() => {
    const now = new Date();
    return list
      .filter(s => dayKey(new Date(s.created_at)) === dayKey(now))
      .reduce((sum, s) => sum + Number(s.total_amount || 0), 0);
  }, [list]);

  const paidCount = list.filter(s => s.payment_status === 'paid').length;
  const dueCount = list.length - paidCount;

  const visible = filter === 'All' ? list : list.filter(s => s.payment_status === (filter === 'Paid' ? 'paid' : 'due'));

  const pills: { label: string; value: 'All' | 'Paid' | 'Due' }[] = [
    { label: `All (${list.length})`, value: 'All' },
    { label: `Paid (${paidCount})`, value: 'Paid' },
    { label: `Due (${dueCount})`, value: 'Due' },
  ];

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('sales.loading')}</div>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Today summary + New sale */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">{t('sales.todayTotal')}</span>
          <p className="font-headline text-headline-lg text-on-surface tabular-nums">{money(todayTotal)}</p>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link
            href="/suppliers/new"
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-md transition-colors duration-state-change"
          >
            <Truck className="w-4 h-4" aria-hidden="true" />
            <span>{t('sales.addSupplier')}</span>
          </Link>
          <Link
            href="/sales/new"
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.newSale')}</span>
          </Link>
        </div>
      </section>

      {/* Filter pills */}
      <div className="flex items-center gap-gutter-sm overflow-x-auto">
        {pills.map(p => (
          <button
            key={p.value}
            type="button"
            onClick={() => setFilter(p.value)}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-state-change ${
              filter === p.value
                ? 'bg-accent text-on-accent'
                : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Sales list */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <Receipt size={44} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">{t('sales.noSales')}</p>
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-sm" aria-label="Sales history">
          {visible.map(s => {
            const paid = s.payment_status === 'paid';
            const dueAmount = Math.max(0, Number(s.total_amount || 0) - Number(s.amount_given || 0));
            const showDue = !paid && dueAmount > 0;
            return (
              <Link
                key={s.id}
                href={`/sales/${s.id}`}
                className={`flex items-center justify-between gap-gutter-md rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change ${paid ? 'bg-accent-container/40' : 'bg-surface'} border border-outline-variant`}
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${paid ? 'bg-surface-container text-on-surface-variant' : 'bg-warning-container text-on-warning-container'}`}>
                    <Users className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-title text-title-md text-on-surface truncate">{s.customer_name || 'Walk-in Customer'}</span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                      #{s.id.slice(0, 4).toUpperCase()} · {s.item_count || 0} items · {when(s.created_at)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                  <span className={`font-title text-title-md tabular-nums ${showDue ? 'text-error' : 'text-on-surface'}`}>{money(showDue ? dueAmount : Number(s.total_amount || 0))}</span>
                  <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                    {paid ? t('common.paid') : t('common.due')}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}