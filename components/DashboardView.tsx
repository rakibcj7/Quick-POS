'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Plus, Package, Receipt, Wallet, CreditCard, Users, ArrowRight, AlertTriangle, Truck } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';

type Sale = { id: string; total_amount: number; amount_given: number; created_at: string; item_count: number; customer_name: string; payment_status: string };
type Product = { id: string; name: string; category: string; stock_qty: number };
type Expense = { id: string; amount: number; expense_date: string; created_at: string };
type Customer = { id: string; name: string; balance_due: number };
type Dash = { sales: Sale[]; products: Product[]; expenses: Expense[]; customers: Customer[] };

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
  const [{ data: sales, error: salesError }, { data: products, error: productsError }, { data: expenses, error: expensesError }, { data: customers, error: customersError }] = await Promise.all([
    supabase.from('sales').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
    supabase.from('products').select('*').eq('shop_id', shopId).eq('archived', false),
    supabase.from('expenses').select('*').eq('shop_id', shopId).gte('expense_date', startToday.toISOString()),
    supabase.from('customers').select('*').eq('shop_id', shopId),
  ]);
  const firstError = salesError || productsError || expensesError || customersError;
  if (firstError) throw firstError;
  return {
    sales: (sales as Sale[] | null) ?? [],
    products: (products as Product[] | null) ?? [],
    expenses: (expenses as Expense[] | null) ?? [],
    customers: (customers as Customer[] | null) ?? [],
  };
}

export default function DashboardView() {
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const shopName = shop?.name ?? 'My Shop';
  const { data, loading, hydrated } = useCachedQuery<Dash>(`dashboard:${shopId}`, () => fetchDash(shopId));
  const d = data ?? { sales: [], products: [], expenses: [], customers: [] };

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

  if (shopLoading || !shopId || !hydrated || (loading && !data)) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">Loading dashboard…</div>;
  }

  return (
    <>
      {/* Hero */}
      <section className="relative bg-primary text-on-primary border border-primary rounded-xl p-gutter-xl flex flex-col gap-gutter-lg overflow-hidden">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-body text-body-md text-on-primary/80">Good morning, {shopName} 👋</span>
            <h2 className="font-headline text-headline-lg text-on-primary">Today&apos;s sales</h2>
          </div>
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent text-on-accent font-label text-label-sm shrink-0">Live</span>
        </div>
        <div className="flex items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-display text-display-lg text-on-primary tabular-nums leading-none">{formatTaka(stats.todayTotal)}</span>
            <span className="font-body text-body-sm text-on-primary/80 tabular-nums">{stats.todayOrders} orders · This week {formatTaka(stats.weekTotal)}</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-gutter-sm">
          <Link href="/sales/new" className="inline-flex items-center justify-center gap-gutter-xs bg-accent text-on-accent hover:bg-accent/90 rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
            <Plus className="w-4 h-4" aria-hidden="true" /> New sale
          </Link>
          <Link href="/suppliers/new" className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-on-surface hover:bg-surface-container-low rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
            <Truck className="w-4 h-4" aria-hidden="true" /> Add supplier
          </Link>
          <Link href="/products/new" className="inline-flex items-center justify-center gap-gutter-xs bg-surface text-on-surface hover:bg-surface-container-low rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
            <Package className="w-4 h-4" aria-hidden="true" /> Add product
          </Link>
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-3 gap-gutter-sm">
        <Link href="/products" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg hover:border-outline transition-colors duration-state-change">
          <Package className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">Products</span>
        </Link>
        <Link href="/sales" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg hover:border-outline transition-colors duration-state-change">
          <Receipt className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">Sales</span>
        </Link>
        <Link href="/expenses" className="flex flex-col items-center justify-center gap-gutter-xs bg-surface border border-outline-variant rounded-lg py-gutter-lg hover:border-outline transition-colors duration-state-change">
          <Wallet className="w-5 h-5 text-primary" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">Expenses</span>
        </Link>
      </section>

      {/* Key Metrics */}
      <section aria-label="Shop summary metrics" className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md items-stretch">
        <Link href="/customers" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">Dues</h2>
            <Wallet className="w-4 h-4 text-warning" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(stats.dueTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{stats.dueCustomers.length} customers</p>
          </div>
        </Link>

        <Link href="/expenses" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">Expenses</h2>
            <CreditCard className="w-4 h-4 text-primary" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(stats.todayExpensesTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{stats.todayExpensesCount} entries today</p>
          </div>
        </Link>

        <Link href="/products" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">In stock</h2>
            <span className="w-6 h-6 rounded-sm bg-accent text-on-accent flex items-center justify-center">
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{stats.inStock.length}</p>
            <p className="font-body text-body-sm text-on-accent-container mt-gutter-xs tabular-nums">{stats.categoryCount} categories</p>
          </div>
        </Link>

        <Link href="/products?filter=low" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">Low stock</h2>
            <AlertTriangle className="w-4 h-4 text-error" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-error tabular-nums">{stats.lowStock}</p>
            <p className="font-body text-body-sm text-on-error-container mt-gutter-xs">Needs restock</p>
          </div>
        </Link>
      </section>

      {/* Recent Sales */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-on-surface">Recent sales</h2>
          <Link href="/sales" className="font-label text-label-md text-primary hover:text-primary-hover">View all</Link>
        </div>

        {d.sales.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg text-center py-8">
            <p className="font-semibold text-on-surface">Your sales will show up here</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">Create your first sale to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {d.sales.map((sale: Sale) => {
              const paid = sale.payment_status === 'paid';
              const dueAmount = Math.max(0, Number(sale.total_amount || 0) - Number(sale.amount_given || 0));
              const showDue = !paid && dueAmount > 0;
              return (
                <Link
                  key={sale.id}
                  href={`/sales/${sale.id}`}
                  className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${paid ? 'bg-surface-container text-on-surface-variant' : 'bg-warning-container text-on-warning-container'}`}>
                      <Users className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate">{sale.customer_name || 'Walk-in Customer'}</span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">{sale.item_count || 0} items · {formatTime(sale.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                    <span className={`font-title text-title-md tabular-nums ${showDue ? 'text-error' : 'text-on-surface'}`}>{formatTaka(showDue ? dueAmount : Number(sale.total_amount || 0))}</span>
                    <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                      {paid ? 'Paid' : 'Due'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="flex flex-col sm:flex-row gap-gutter-sm">
        <Link href="/sales/new" className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary hover:bg-primary-hover rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
          <Plus className="w-5 h-5" aria-hidden="true" /> New sale
        </Link>
        <Link href="/suppliers/new" className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-surface text-on-surface border border-outline-variant hover:border-primary hover:text-primary rounded-md py-gutter-md font-label text-label-lg transition-colors duration-state-change">
          <Truck className="w-5 h-5" aria-hidden="true" /> Add supplier
        </Link>
      </div>
    </>
  );
}