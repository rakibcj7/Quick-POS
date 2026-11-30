'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Printer } from 'lucide-react';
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
  customer_name: string | null;
  total_amount: number;
  amount_given: number;
  change_due: number;
  item_count: number;
  payment_status: string;
  created_at: string;
};

type Payment = {
  id: string;
  sale_id: string;
  method: string;
  amount: number;
};

type Repayment = {
  id: string;
  amount: number;
  method: string;
  created_at: string;
};

type DailyReport = {
  id: string;
  report_date: string;
  total_sales: number;
  total_orders: number;
  due_amount: number;
  cash_amount: number;
  bkash_amount: number;
  nagad_amount: number;
  rocket_amount: number;
  other_amount: number;
  opening_cash: number;
  closing_cash: number;
  details: unknown;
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
    .select('id, customer_name, total_amount, amount_given, change_due, item_count, payment_status, created_at')
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Sale[] | null) ?? [];
}

async function fetchPayments(shopId: string): Promise<Payment[]> {
  const supabase = createClient();
  const saleQuery = await supabase.from('sales').select('id').eq('shop_id', shopId);
  const saleIds = saleQuery.data?.map((s: { id: string }) => s.id) ?? [];
  if (saleIds.length === 0) return [];
  const { data, error } = await supabase
    .from('payments')
    .select('id, sale_id, method, amount')
    .in('sale_id', saleIds);
  if (error) throw error;
  return (data as Payment[] | null) ?? [];
}

async function fetchRepayments(shopId: string): Promise<Repayment[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('repayments')
    .select('id, amount, method, created_at')
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Repayment[] | null) ?? [];
}

async function fetchSavedReports(shopId: string): Promise<DailyReport[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('daily_reports')
    .select('*')
    .eq('shop_id', shopId)
    .order('report_date', { ascending: false });
  if (error) throw error;
  return (data as DailyReport[] | null) ?? [];
}

function formatReportTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ReportsView() {
  const { t, lang } = useApp();
  const searchParams = useSearchParams();
  const generateRequested = searchParams.get('generate') === '1';
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-US';

  const [mode, setMode] = useState<Mode>('day');
  const [anchor, setAnchor] = useState<string>('');
  const [savingReport, setSavingReport] = useState(false);
  const [reportSaved, setReportSaved] = useState(false);
  const [reportError, setReportError] = useState('');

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

  const { data: paymentData } = useCachedQuery<Payment[]>(
    shopId ? `reports:payments:${shopId}` : 'reports:payments:pending',
    async () => {
      if (!shopId) throw new Error('Shop not resolved');
      return fetchPayments(shopId);
    },
  );
  const payments = paymentData ?? [];

  const { data: repaymentData } = useCachedQuery<Repayment[]>(
    shopId ? `reports:repayments:${shopId}` : 'reports:repayments:pending',
    async () => {
      if (!shopId) throw new Error('Shop not resolved');
      return fetchRepayments(shopId);
    },
  );
  const repayments = repaymentData ?? [];

  const { data: savedReportData } = useCachedQuery<DailyReport[]>(
    shopId ? `reports:saved:${shopId}` : 'reports:saved:pending',
    async () => {
      if (!shopId) throw new Error('Shop not resolved');
      return fetchSavedReports(shopId);
    },
  );
  const savedReports = savedReportData ?? [];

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

  const methodLabel = (method: string): string => {
    const n = (method || '').toLowerCase();
    if (n === 'bkash') return t('common.bkash');
    if (n === 'nagad') return t('common.nagad');
    if (n === 'rocket') return t('common.rocket');
    if (n === 'cash') return t('common.cash');
    return t('common.other');
  };

  if (shopLoading || !shopId || !hydrated || !anchor || !view) {
    return (
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        {t('reports.loading')}
      </div>
    );
  }

  const { buckets, rangeLabel, total, orders, avg } = view;
  const isToday = anchor === todayKey();

  const daySales = mode === 'day'
    ? sales.filter(s => dayKeyOf(new Date(s.created_at)) === anchor)
    : [];
  const daySaleIds = new Set(daySales.map(s => s.id));
  const dayPayments = payments.filter(p => daySaleIds.has(p.sale_id));
  const dayRepayments = repayments.filter(r => dayKeyOf(new Date(r.created_at)) === anchor);

  const paymentTotals = { cash: 0, bkash: 0, nagad: 0, rocket: 0, other: 0 };
  for (const payment of dayPayments) {
    const method = payment.method?.toLowerCase();
    if (method === 'cash') paymentTotals.cash += Number(payment.amount || 0);
    else if (method === 'bkash') paymentTotals.bkash += Number(payment.amount || 0);
    else if (method === 'nagad') paymentTotals.nagad += Number(payment.amount || 0);
    else if (method === 'rocket') paymentTotals.rocket += Number(payment.amount || 0);
    else paymentTotals.other += Number(payment.amount || 0);
  }
  for (const repayment of dayRepayments) {
    const method = repayment.method?.toLowerCase();
    if (method === 'cash') paymentTotals.cash += Number(repayment.amount || 0);
    else if (method === 'bkash') paymentTotals.bkash += Number(repayment.amount || 0);
    else if (method === 'nagad') paymentTotals.nagad += Number(repayment.amount || 0);
    else if (method === 'rocket') paymentTotals.rocket += Number(repayment.amount || 0);
    else paymentTotals.other += Number(repayment.amount || 0);
  }

  const dayDue = daySales.reduce((sum, sale) =>
    sum + Math.max(0, Number(sale.total_amount || 0) - Number(sale.amount_given || 0)), 0);
  const dayTotal = daySales.reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0);
  const openingCash = Number(localStorage.getItem(`qpos_day_open:${shopId}:${anchor}`) || 0);

  const saveDailyReport = async () => {
    if (!shopId || mode !== 'day') return;
    setSavingReport(true);
    setReportSaved(false);
    setReportError('');
    const supabase = createClient();
    const details = daySales.map(sale => ({
      id: sale.id,
      time: formatReportTime(sale.created_at),
      customer: sale.customer_name || 'Walk-in Customer',
      items: Number(sale.item_count || 0),
      total: Number(sale.total_amount || 0),
      received: Number(sale.amount_given || 0),
      due: Math.max(0, Number(sale.total_amount || 0) - Number(sale.amount_given || 0)),
      status: sale.payment_status,
      payments: dayPayments
        .filter(p => p.sale_id === sale.id)
        .map(p => ({ method: p.method, amount: Number(p.amount || 0) })),
    }));

    const openingCash = Number(localStorage.getItem(`qpos_day_open:${shopId}:${anchor}`) || 0);

    const report = {
      shop_id: shopId,
      report_date: anchor,
      total_sales: dayTotal,
      total_orders: daySales.length,
      due_amount: dayDue,
      cash_amount: paymentTotals.cash,
      bkash_amount: paymentTotals.bkash,
      nagad_amount: paymentTotals.nagad,
      rocket_amount: paymentTotals.rocket,
      other_amount: paymentTotals.other,
      opening_cash: openingCash,
      details,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('daily_reports')
      .upsert(report, { onConflict: 'shop_id,report_date' });

    if (error) setReportError(error.message);
    else setReportSaved(true);
    setSavingReport(false);
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {generateRequested && (
        <section className="rounded-xl border border-primary/20 bg-primary-container p-gutter-lg flex items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg text-on-primary-container">{t('reports.cashCloseTitle')}</h2>
            <p className="font-body text-body-sm text-on-primary-container/80 mt-gutter-xs">{t('reports.cashCloseDesc')}</p>
          </div>
          <button
            type="button"
            onClick={async () => { await saveDailyReport(); window.print(); }}
            className="inline-flex items-center gap-gutter-xs rounded-md bg-primary text-on-primary px-gutter-md py-gutter-md font-label text-label-md hover:bg-primary-hover shrink-0"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            {t('reports.generateReport')}
          </button>
        </section>
      )}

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

      {mode === 'day' && (
        <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-title-lg text-on-surface">{t('reports.dailyClosing')}</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">{rangeLabel}</p>
            </div>
            <button
              type="button"
              onClick={saveDailyReport}
              disabled={savingReport}
              className="inline-flex items-center rounded-md bg-primary text-on-primary px-gutter-md py-gutter-sm font-label text-label-md hover:bg-primary-hover disabled:opacity-50 shrink-0"
            >
              {savingReport ? t('common.saving') : t('reports.saveReport')}
            </button>
          </div>

          {reportError && <p role="alert" className="text-error text-body-sm">{reportError}</p>}
          {reportSaved && <p className="text-success text-body-sm">{t('reports.reportSavedFor')} {anchor}.</p>}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-sm">
            {[
              [t('reports.startCash'), openingCash],
              [t('reports.cashSales'), paymentTotals.cash],
              [t('common.bkash'), paymentTotals.bkash],
              [t('common.nagad'), paymentTotals.nagad],
              [t('common.rocket'), paymentTotals.rocket],
              [t('common.other'), paymentTotals.other],
              [t('reports.customerDues'), dayDue],
            ].map(([label, amount]) => (
              <div key={String(label)} className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
                <p className="font-label text-label-sm text-on-surface-variant">{label}</p>
                <p className="font-headline text-headline-md text-on-surface tabular-nums mt-gutter-xs">{money(Number(amount))}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-on-surface">{t('reports.salesList')}</h3>
            {daySales.length === 0 ? (
              <p className="text-center py-gutter-lg text-on-surface-variant">{t('reports.noSalesDay')}</p>
            ) : (
              daySales.map(sale => {
                const salePayments = dayPayments.filter(p => p.sale_id === sale.id);
                const due = Math.max(0, Number(sale.total_amount || 0) - Number(sale.amount_given || 0));
                return (
                  <div key={sale.id} className="rounded-lg border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-start justify-between gap-gutter-md">
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface">{sale.customer_name || t('dashboard.walkIn')}</p>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">{formatReportTime(sale.created_at)} · {sale.item_count || 0} {t('common.items')}</p>
                      </div>
                      <p className="font-headline text-headline-md text-primary tabular-nums shrink-0">{money(Number(sale.total_amount || 0))}</p>
                    </div>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {salePayments.length === 0 ? (
                        <span className="rounded-full bg-surface-container px-gutter-sm py-gutter-xs text-label-sm">{t('reports.noPaymentRecord')}</span>
                      ) : salePayments.map(payment => (
                        <span key={payment.id} className="rounded-full bg-accent-container text-on-accent-container px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums">
                          {methodLabel(payment.method)}: {money(Number(payment.amount || 0))}
                        </span>
                      ))}
                      {due > 0 && (
                        <span className="rounded-full bg-warning-container text-on-warning-container px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums">{t('saleCart.dueLabel')} {money(due)}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {savedReports.length > 0 && (
            <div className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-lg">
              <h3 className="font-title text-title-md text-on-surface">{t('reports.savedDaily')}</h3>
              {savedReports.map(report => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setAnchor(report.report_date)}
                  className="rounded-lg border border-outline-variant bg-surface hover:border-primary p-gutter-md flex items-center justify-between gap-gutter-md text-left"
                >
                  <span className="font-title text-title-md text-on-surface">{report.report_date}</span>
                  <span className="font-headline text-title-lg text-primary tabular-nums">{money(Number(report.total_sales || 0))}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}