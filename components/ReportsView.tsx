'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';

type Sale = {
  id: string;
  total_amount: number;
  amount_given: number;
  payment_status: string;
  created_at: string;
};

type Mode = 'day' | 'week' | 'month';

type Bucket = { label: string; sales: number; orders: number };

const TIME_ZONE = 'Asia/Dhaka';

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function compact(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
  return String(Math.round(n));
}

function hour12(h: number): string {
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return `${h > 12 ? h - 12 : h} ${h >= 12 ? 'PM' : 'AM'}`;
}

function dayKeyOf(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

function todayKey(): string {
  return dayKeyOf(new Date());
}

function parseKey(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

function keyFromUTC(y: number, m: number, d: number): string {
  return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
}

function shiftDay(key: string, delta: number): string {
  const { y, m, d } = parseKey(key);
  return keyFromUTC(y, m, d + delta);
}

function shiftMonth(key: string, delta: number): string {
  const { y, m } = parseKey(key);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return dt.toISOString().slice(0, 10);
}

function hourOf(iso: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const raw = Number(parts.find(p => p.type === 'hour')?.value ?? '0');
  return raw % 24;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

async function fetchSales(shopId: string): Promise<Sale[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('sales')
    .select('id, total_amount, amount_given, payment_status, created_at')
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Sale[] | null) ?? [];
}

export default function ReportsView() {
  const { t, lang } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-US';

  const [mode, setMode] = useState<Mode>('day');
  const [anchor, setAnchor] = useState<string>('');

  useEffect(() => {
    setAnchor(todayKey());
  }, []);

  const { data, hydrated } = useCachedQuery<Sale[]>(
    shopId ? `reports:sales:${shopId}` : 'reports:sales:pending',
    async () => {
      if (!shopId) throw new Error('Shop not resolved');
      return fetchSales(shopId);
    },
  );
  const sales = data ?? [];

  const view = useMemo(() => {
    if (!anchor) return null;
    const { y, m, d } = parseKey(anchor);

    let keys: string[] = [];
    let buckets: Bucket[] = [];
    let rangeLabel = '';

    if (mode === 'day') {
      keys = [anchor];
      buckets = Array.from({ length: 24 }, (_, h) => ({
        label: hour12(h),
        sales: 0,
        orders: 0,
      }));
      rangeLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      });
    } else if (mode === 'week') {
      keys = Array.from({ length: 7 }, (_, i) => shiftDay(anchor, i - 6));
      buckets = keys.map(k => {
        const p = parseKey(k);
        return {
          label: new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString(locale, {
            weekday: 'short',
            timeZone: 'UTC',
          }),
          sales: 0,
          orders: 0,
        };
      });
      const start = parseKey(keys[0]);
      const end = parseKey(keys[keys.length - 1]);
      const fmt = (p: { y: number; m: number; d: number }) =>
        new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString(locale, {
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        });
      rangeLabel = `${fmt(start)} – ${fmt(end)}`;
    } else {
      const dim = daysInMonth(y, m);
      keys = Array.from({ length: dim }, (_, i) => keyFromUTC(y, m, i + 1));
      buckets = keys.map((_, i) => ({ label: String(i + 1), sales: 0, orders: 0 }));
      rangeLabel = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
    }

    const keySet = new Set(keys);
    let total = 0;
    let orders = 0;
    for (const s of sales) {
      const key = dayKeyOf(new Date(s.created_at));
      if (!keySet.has(key)) continue;
      const amount = Number(s.total_amount || 0);
      total += amount;
      orders += 1;
      if (mode === 'day') {
        buckets[hourOf(s.created_at)].sales += amount;
        buckets[hourOf(s.created_at)].orders += 1;
      } else {
        const idx = keys.indexOf(key);
        if (idx >= 0) {
          buckets[idx].sales += amount;
          buckets[idx].orders += 1;
        }
      }
    }

    return {
      buckets,
      rangeLabel,
      total,
      orders,
      avg: orders > 0 ? total / orders : 0,
    };
  }, [sales, mode, anchor, locale]);

  const navigate = (dir: -1 | 1) => {
    if (!anchor) return;
    if (mode === 'day') setAnchor(shiftDay(anchor, dir));
    else if (mode === 'week') setAnchor(shiftDay(anchor, dir * 7));
    else setAnchor(shiftMonth(anchor, dir));
  };

  const chartTitle =
    mode === 'day' ? t('reports.hourlySales') : t('reports.dailySales');

  if (shopLoading || !shopId || !hydrated || !anchor || !view) {
    return (
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        {t('reports.loading')}
      </div>
    );
  }

  const { buckets, rangeLabel, total, orders, avg } = view;
  const isToday = anchor === todayKey();

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Mode switch */}
      <div
        className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-md bg-surface-container border border-outline-variant"
        role="tablist"
        aria-label={t('reports.mode')}
      >
        {(['day', 'week', 'month'] as const).map(m => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`py-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ${
              mode === m ? 'bg-accent text-on-accent' : 'text-on-surface'
            }`}
          >
            {t(`reports.${m}`)}
          </button>
        ))}
      </div>

      {/* Date navigator */}
      <div className="flex items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={t('reports.prev')}
          className="w-10 h-10 rounded-md border border-outline-variant bg-surface flex items-center justify-center text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="flex flex-col items-center gap-gutter-xs">
          <span className="font-title text-title-md text-on-surface text-center">{rangeLabel}</span>
          {!isToday && (
            <button
              type="button"
              onClick={() => setAnchor(todayKey())}
              className="font-label text-label-sm text-primary hover:text-primary-hover"
            >
              {t('reports.today')}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigate(1)}
          aria-label={t('reports.next')}
          className="w-10 h-10 rounded-md border border-outline-variant bg-surface flex items-center justify-center text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Summary */}
      <section className="grid grid-cols-3 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
          <p className="font-label text-label-sm text-on-surface-variant">{t('reports.totalSales')}</p>
          <p className="font-headline text-headline-md text-primary tabular-nums mt-gutter-xs">{money(total)}</p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
          <p className="font-label text-label-sm text-on-surface-variant">{t('reports.orders')}</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-gutter-xs">{orders}</p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
          <p className="font-label text-label-sm text-on-surface-variant">{t('reports.avgSale')}</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-gutter-xs">{money(avg)}</p>
        </div>
      </section>

      {/* Chart */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
        <h2 className="font-title text-title-md text-on-surface mb-gutter-md">{chartTitle}</h2>
        {total === 0 ? (
          <div className="text-center py-10 text-on-surface-variant font-body text-body-md">
            {t('reports.noSales')}
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--outline-variant, #e5e7eb)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={false}
                  interval={mode === 'month' ? 2 : mode === 'day' ? 2 : 0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickFormatter={compact}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(220, 38, 38, 0.08)' }}
                  formatter={(v) => money(Number(v))}
                  labelFormatter={(l) => `${l}`}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sales" fill="#dc2626" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}