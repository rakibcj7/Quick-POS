'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Plus, Package, Receipt, Wallet, CreditCard, Users, ArrowRight, AlertTriangle } from 'lucide-react';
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

export default function DashboardView() {
  const { t, lang } = useApp();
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
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent text-on-accent font-label text-label-sm shrink-0">{t('common.live')}</span>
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
    </>
  );
}