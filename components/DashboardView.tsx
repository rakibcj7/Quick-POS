'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Package, Receipt, Wallet, CreditCard, Users, ArrowRight, AlertTriangle, ChevronDown, X, Coffee, LockKeyhole, Store, Printer } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';

type Sale = { id: string; customer_id: string | null; total_amount: number; amount_given: number; created_at: string; item_count: number; customer_name: string; payment_status: string };
type Product = { id: string; name: string; category: string; stock_qty: number };
type Expense = { id: string; amount: number; expense_date: string; created_at: string };
type Customer = { id: string; name: string; balance_due: number };
type Repayment = { id: string; customer_id: string; amount: number; remark: string | null; created_at: string };
type Dash = { sales: Sale[]; products: Product[]; expenses: Expense[]; customers: Customer[]; repayments: Repayment[] };

function formatTaka(amount: number): string {
  const hasFraction = amount % 1 !== 0;
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT', minimumFractionDigits: hasFraction ? 2 : 0, maximumFractionDigits: 2 }).format(amount);
}
function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

async function fetchDash(shopId: string): Promise<Dash> {
  const supabase = createClient();
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  const startWeek = new Date(); startWeek.setHours(0, 0, 0, 0); startWeek.setDate(startWeek.getDate() - 6);
  const [{ data: sales, error: salesError }, { data: products, error: productsError }, { data: expenses, error: expensesError }, { data: customers, error: customersError }, { data: repayments, error: repaymentsError }] = await Promise.all([
    supabase.from('sales').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
    supabase.from('products').select('*').eq('shop_id', shopId).eq('archived', false),
    supabase.from('expenses').select('*').eq('shop_id', shopId).gte('expense_date', startToday.toISOString()),
    supabase.from('customers').select('*').eq('shop_id', shopId),
    supabase.from('repayments').select('id, customer_id, amount, remark, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
  ]);
  const firstError = salesError || productsError || expensesError || customersError || repaymentsError;
  if (firstError) throw firstError;
  return {
    sales: (sales as Sale[] | null) ?? [],
    products: (products as Product[] | null) ?? [],
    expenses: (expenses as Expense[] | null) ?? [],
    customers: (customers as Customer[] | null) ?? [],
    repayments: (repayments as Repayment[] | null) ?? [],
  };
}

type ShopStatus = 'open' | 'break' | 'temporary_closed' | 'cash_closed';

function dashboardDayKey(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

export default function DashboardView() {
  const { t, lang } = useApp();
  const router = useRouter();
  const [statusOpen, setStatusOpen] = useState(false);
  const [shopStatus, setShopStatus] = useState<ShopStatus>('open');
  const [breakMinutes, setBreakMinutes] = useState('30');
  const [closeChoice, setCloseChoice] = useState<'temporary' | 'cash' | null>(null);
  const [openingPrompt, setOpeningPrompt] = useState(false);
  const [closingPrompt, setClosingPrompt] = useState(false);
  const [openingAmount, setOpeningAmount] = useState('');
  const [closingAmount, setClosingAmount] = useState('');
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const shopName = shop?.name ?? 'My Shop';
  const dashboardKey = shopId ? `dashboard:${shopId}` : 'dashboard:pending';
  const { data, loading, hydrated } = useCachedQuery<Dash>(dashboardKey, async () => {
    if (!shopId) throw new Error('Shop not resolved');
    return fetchDash(shopId);
  });
  const d = { sales: [], products: [], expenses: [], customers: [], repayments: [], ...(data ?? {}) };

  const stats = useMemo(() => {
    const now = new Date();
    const tKey = dayKey(now);
    const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
    const startWeek = new Date(); startWeek.setHours(0, 0, 0, 0); startWeek.setDate(startWeek.getDate() - 6);

    const todaySales = d.sales.filter(s => new Date(s.created_at) >= startToday);
    const todayTotal = todaySales.reduce((s, x) => s + Number(x.total_amount || 0), 0);
    const weekTotal = d.sales.filter(s => new Date(s.created_at) >= startWeek).reduce((s, x) => s + Number(x.total_amount || 0), 0);
    const dueCustomers = d.customers.filter(c => Number(c.balance_due || 0) > 0).sort((a, b) => Number(b.balance_due) - Number(a.balance_due));
    const dueTotal = dueCustomers.reduce((s, c) => s + Number(c.balance_due || 0), 0);
    const inStock = d.products.filter(p => Number(p.stock_qty) > 5);
    const lowStock = d.products.filter(p => Number(p.stock_qty) <= 5).length;
    const categoryCount = new Set(d.products.map(p => p.category || 'General')).size;
    const todayExpensesTotal = d.expenses.filter(e => dayKey(new Date(e.expense_date || e.created_at)) === tKey).reduce((s, e) => s + Number(e.amount || 0), 0);
    return { todayTotal, todayOrders: todaySales.length, weekTotal, dueCustomers, dueTotal, inStock, lowStock, categoryCount, todayExpensesTotal, todayExpensesCount: d.expenses.length };
  }, [d]);

  const transactions = useMemo(() => {
    const sales = d.sales ?? [];
    const repayments = d.repayments ?? [];
    const customers = d.customers ?? [];
    const nameOf = (id: string | null) =>
      (id && customers.find(c => c.id === id)?.name) || t('dashboard.walkIn');
    const saleRows = sales.map(s => {
      const paid = s.payment_status === 'paid';
      const dueAmount = Math.max(0, Number(s.total_amount || 0) - Number(s.amount_given || 0));
      const showDue = !paid && dueAmount > 0;
      return {
        kind: 'sale' as const,
        id: s.id,
        name: s.customer_name || nameOf(s.customer_id),
        amount: showDue ? dueAmount : Number(s.total_amount || 0),
        paid,
        created_at: s.created_at,
        itemCount: s.item_count || 0,
        href: `/sales/${s.id}`,
      };
    });
    const repaymentRows = repayments.map(r => ({
      kind: 'repayment' as const,
      id: r.id,
      name: nameOf(r.customer_id),
      amount: Number(r.amount || 0),
      paid: true,
      created_at: r.created_at,
      itemCount: 0,
      href: r.customer_id ? `/customers/${r.customer_id}` : '/customers',
    }));
    return [...saleRows, ...repaymentRows]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8);
  }, [d, t]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('qpos_shop_status');
      if (saved === 'open' || saved === 'break' || saved === 'temporary_closed' || saved === 'cash_closed') {
        setShopStatus(saved);
      }
      const savedBreak = localStorage.getItem('qpos_shop_break_minutes');
      if (savedBreak) setBreakMinutes(savedBreak);
    } catch {
      // Status remains open when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!shopId) return;
    const day = dashboardDayKey();
    const openingKey = `qpos_day_open:${shopId}:${day}`;
    try {
      const savedOpening = localStorage.getItem(openingKey);
      if (savedOpening !== null) {
        setOpeningAmount(savedOpening);
      }
      const savedStatus = localStorage.getItem('qpos_shop_status');
      if (!savedOpening && savedStatus !== 'temporary_closed' && savedStatus !== 'cash_closed') {
        setOpeningPrompt(true);
      }
    } catch {
      // Opening prompt can still be shown when storage is unavailable.
      setOpeningPrompt(true);
    }
  }, [shopId]);

  const saveStatus = (status: ShopStatus) => {
    setShopStatus(status);
    try {
      localStorage.setItem('qpos_shop_status', status);
      if (status === 'break') localStorage.setItem('qpos_shop_break_minutes', breakMinutes);
    } catch {
      // The current session state still updates if storage is unavailable.
    }
  };

  const confirmOpening = () => {
    if (!shopId) return;
    const amount = Math.max(0, Number(openingAmount) || 0);
    const day = dashboardDayKey();
    try {
      localStorage.setItem(`qpos_day_open:${shopId}:${day}`, String(amount));
    } catch {
      // The in-memory amount remains available for this session.
    }
    setOpeningAmount(String(amount));
    setOpeningPrompt(false);
    saveStatus('open');
  };

  const confirmClosing = () => {
    if (!shopId) return;
    const amount = Math.max(0, Number(closingAmount) || 0);
    const day = dashboardDayKey();
    try {
      localStorage.setItem(`qpos_day_close:${shopId}:${day}`, String(amount));
    } catch {
      // The in-memory amount remains available for this session.
    }
    setClosingAmount(String(amount));
    setClosingPrompt(false);
    setStatusOpen(false);
    setCloseChoice(null);
    saveStatus('cash_closed');
    router.push('/reports?generate=1');
  };

  const statusLabel = shopStatus === 'open'
    ? 'Open'
    : shopStatus === 'break'
      ? `On break · ${breakMinutes} min`
      : shopStatus === 'temporary_closed'
        ? 'Temporarily closed'
        : 'Cash closed';

  if (shopLoading || !shopId || !hydrated || (loading && !data)) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('dashboard.loading')}</div>;
  }

  return (
    <>
      {/* Hero */}
      <section className="relative bg-primary text-on-primary border border-primary rounded-xl p-gutter-xl flex flex-col gap-gutter-lg overflow-hidden">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-body text-body-md text-on-primary/80">{t('dashboard.greeting')}, {shopName} 👋</span>
            <h2 className="font-headline text-headline-lg text-on-primary">{t('dashboard.todaySales')}</h2>
          </div>
          <button
            type="button"
            onClick={() => setStatusOpen(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface text-on-surface font-label text-label-sm shrink-0 shadow-sm hover:bg-surface-container-low transition-colors duration-state-change"
            aria-haspopup="dialog"
          >
            {shopStatus === 'break' ? <Coffee className="w-3.5 h-3.5" aria-hidden="true" /> : shopStatus === 'open' ? <Store className="w-3.5 h-3.5" aria-hidden="true" /> : <LockKeyhole className="w-3.5 h-3.5" aria-hidden="true" />}
            {statusLabel}
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-display text-display-lg text-on-primary tabular-nums leading-none">{formatTaka(stats.todayTotal)}</span>
            <span className="font-body text-body-sm text-on-primary/80 tabular-nums">{stats.todayOrders} {t('dashboard.ordersWeek')} {formatTaka(stats.weekTotal)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <Link href="/sales/new" className="inline-flex items-center justify-center gap-gutter-xs bg-accent text-on-accent hover:bg-accent/90 rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
            <Plus className="w-4 h-4" aria-hidden="true" /> {t('nav.newSale')}
          </Link>
          <Link href="/products/new" className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-on-surface hover:bg-surface-container-low rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
            <Package className="w-4 h-4" aria-hidden="true" /> {t('dashboard.addProduct')}
          </Link>
        </div>
      </section>

      {/* Quick actions */}
      <section className="flex gap-gutter-sm overflow-x-auto pb-1">
        <Link href="/products" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg px-gutter-md min-w-[6.5rem] flex-1 hover:border-outline transition-colors duration-state-change">
          <Package className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">{t('nav.products')}</span>
        </Link>
        <Link href="/sales" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg px-gutter-md min-w-[6.5rem] flex-1 hover:border-outline transition-colors duration-state-change">
          <Receipt className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">{t('nav.sales')}</span>
        </Link>
        <Link href="/customers" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg px-gutter-md min-w-[6.5rem] flex-1 hover:border-outline transition-colors duration-state-change">
          <Users className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">{t('nav.customers')}</span>
        </Link>
        <Link href="/expenses" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg px-gutter-md min-w-[6.5rem] flex-1 hover:border-outline transition-colors duration-state-change">
          <Wallet className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">{t('nav.expenses')}</span>
        </Link>
      </section>

      {/* Key Metrics */}
      <section aria-label="Shop summary metrics" className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md items-stretch">
        <Link href="/customers" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">{t('dashboard.dues')}</h2>
            <Wallet className="w-4 h-4 text-warning" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(stats.dueTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{stats.dueCustomers.length} {t('dashboard.customersCount')}</p>
          </div>
        </Link>

        <Link href="/expenses" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">{t('nav.expenses')}</h2>
            <CreditCard className="w-4 h-4 text-primary" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(stats.todayExpensesTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{stats.todayExpensesCount} {t('dashboard.entriesToday')}</p>
          </div>
        </Link>

        <Link href="/products" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">{t('dashboard.inStock')}</h2>
            <span className="w-6 h-6 rounded-sm bg-accent text-on-accent flex items-center justify-center">
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{stats.inStock.length}</p>
            <p className="font-body text-body-sm text-on-accent-container mt-gutter-xs tabular-nums">{stats.categoryCount} {t('dashboard.categories')}</p>
          </div>
        </Link>

        <Link href="/products?filter=low" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">{t('dashboard.lowStock')}</h2>
            <AlertTriangle className="w-4 h-4 text-error" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-error tabular-nums">{stats.lowStock}</p>
            <p className="font-body text-body-sm text-on-error-container mt-gutter-xs">{t('dashboard.needsRestock')}</p>
          </div>
        </Link>
      </section>

      {/* Recent transactions */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-on-surface">{t('dashboard.transactions')}</h2>
          <Link href="/sales" className="font-label text-label-md text-primary hover:text-primary-hover">{t('dashboard.viewAll')}</Link>
        </div>

        {transactions.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg text-center py-8">
            <p className="font-semibold text-on-surface">{t('dashboard.emptyTitle')}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">{t('dashboard.emptyText')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {transactions.map(tx => {
              const isRepay = tx.kind === 'repayment';
              return (
                <Link
                  key={`${tx.kind}-${tx.id}`}
                  href={tx.href}
                  className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isRepay ? 'bg-accent-container text-on-accent-container' : tx.paid ? 'bg-surface-container text-on-surface-variant' : 'bg-warning-container text-on-warning-container'}`}>
                      {isRepay ? <Wallet className="w-4 h-4" aria-hidden="true" /> : <Users className="w-4 h-4" aria-hidden="true" />}
                    </span>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate">{tx.name}</span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                        {isRepay ? t('dashboard.repayment') : `${tx.itemCount} ${t('dashboard.items')}`} · {formatTime(tx.created_at)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                    <span className={`font-title text-title-md tabular-nums ${!isRepay && !tx.paid ? 'text-error' : isRepay ? 'text-on-accent-container' : 'text-on-surface'}`}>{formatTaka(tx.amount)}</span>
                    <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${isRepay ? 'bg-accent-container text-on-accent-container' : tx.paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                      {isRepay ? t('dashboard.repayment') : tx.paid ? t('common.paid') : t('common.due')}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Link href="/sales/new" className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary hover:bg-primary-hover rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
        <Plus className="w-5 h-5" aria-hidden="true" /> {t('nav.newSale')}
      </Link>

      {/* Opening cash modal */}
      {openingPrompt && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 p-gutter-md" role="dialog" aria-modal="true" aria-label="Start day cash amount">
          <div className="w-full max-w-sm rounded-xl bg-surface border border-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Start the day</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">How much cash is in the counter?</p>
            </div>
            <label htmlFor="opening-cash" className="font-label text-label-md text-on-surface">Opening cash</label>
            <input
              id="opening-cash"
              type="number"
              inputMode="decimal"
              min="0"
              autoFocus
              value={openingAmount}
              onChange={e => setOpeningAmount(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') confirmOpening(); }}
              placeholder="0"
              className="w-full h-14 rounded-lg border-2 border-outline-variant bg-surface px-gutter-md text-center font-mono text-headline-md text-on-surface tabular-nums focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmOpening}
              className="h-12 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover"
            >
              Save & open shop
            </button>
          </div>
        </div>
      )}

      {/* Closing cash modal */}
      {closingPrompt && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 p-gutter-md" role="dialog" aria-modal="true" aria-label="End day cash amount">
          <div className="w-full max-w-sm rounded-xl bg-surface border border-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Cash close</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">Count the cash in the counter and enter it.</p>
            </div>
            <label htmlFor="closing-cash" className="font-label text-label-md text-on-surface">Closing cash</label>
            <input
              id="closing-cash"
              type="number"
              inputMode="decimal"
              min="0"
              autoFocus
              value={closingAmount}
              onChange={e => setClosingAmount(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') confirmClosing(); }}
              placeholder="0"
              className="w-full h-14 rounded-lg border-2 border-outline-variant bg-surface px-gutter-md text-center font-mono text-headline-md text-on-surface tabular-nums focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmClosing}
              className="h-12 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover"
            >
              Save closing cash & generate report
            </button>
          </div>
        </div>
      )}

      {/* Shop status modal */}
      {statusOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-gutter-md" role="dialog" aria-modal="true" aria-label="Shop status">
          <div className="w-full max-w-md rounded-xl bg-surface border border-outline-variant shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Shop status</h2>
                <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">Choose the current state of {shopName}</p>
              </div>
              <button type="button" onClick={() => { setStatusOpen(false); setCloseChoice(null); }} className="p-gutter-xs rounded-md text-on-surface-variant hover:bg-surface-container" aria-label="Close">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => { saveStatus('open'); setStatusOpen(false); setCloseChoice(null); }}
              className="flex items-center gap-gutter-md w-full p-gutter-md rounded-lg border text-left transition-colors duration-state-change border-outline-variant bg-surface text-on-surface hover:border-primary"
            >
              <Store className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="font-title text-title-md">Open</span>
            </button>

            <div className="rounded-lg border p-gutter-md flex flex-col gap-gutter-sm border-outline-variant bg-surface">
              <div className="flex items-center gap-gutter-md">
                <Coffee className="w-5 h-5 text-warning shrink-0" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">On break</span>
              </div>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {['15', '30', '60'].map(minutes => (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => { setBreakMinutes(minutes); saveStatus('break'); setStatusOpen(false); setCloseChoice(null); }}
                    className="py-gutter-sm rounded-md border font-label text-label-md border-outline-variant bg-surface text-on-surface hover:border-primary"
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-outline-variant bg-surface p-gutter-md flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCloseChoice(closeChoice === 'temporary' ? null : 'temporary')}
                className="flex items-center gap-gutter-md w-full text-left text-on-surface"
              >
                <LockKeyhole className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="font-title text-title-md">Close shop</span>
                <ChevronDown className="w-4 h-4 ml-auto" aria-hidden="true" />
              </button>

              {closeChoice === 'temporary' && (
                <div className="grid grid-cols-1 gap-gutter-sm pt-gutter-xs">
                  <button type="button" onClick={() => { saveStatus('temporary_closed'); setStatusOpen(false); setCloseChoice(null); }} className="py-gutter-md rounded-md border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-lg hover:border-primary">
                    Temporary close
                  </button>
                  <button type="button" onClick={() => { setClosingAmount(''); setClosingPrompt(true); }} className="py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover">
                    Cash close · Generate report
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}