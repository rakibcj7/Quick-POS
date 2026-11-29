import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Wallet,
  CreditCard,
  Package,
  AlertTriangle,
  Plus,
  ReceiptText,
  Users,
} from 'lucide-react';
import AppShell from '@/components/AppShell';

type Product = { stock_qty: number; archived: boolean; sell_price: number; unit: string; category: string; name: string; id: string };
type Customer = { balance_due: number; id: string };
type Expense = { amount: number; expense_date: string; id: string };
type Sale = { total_amount: number; amount_given: number; created_at: string; item_count: number; customer_name: string; payment_status: string; id: string };

function formatTaka(amount: number): string {
  const hasFraction = amount % 1 !== 0;
  return new Intl.NumberFormat('bn-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }
  const userId = user.id;

  const { data: shop } = await supabase
    .from('shops')
    .select('*')
    .eq('owner_id', userId)
    .maybeSingle();

  if (!shop) {
    redirect('/setup');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const [salesRes, yesterdayRes, productsRes, customersRes, expensesRes] = await Promise.all([
    supabase
      .from('sales')
      .select('*')
      .eq('shop_id', shop?.id)
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false }),
    supabase
      .from('sales')
      .select('total_amount')
      .eq('shop_id', shop?.id)
      .gte('created_at', yesterday.toISOString())
      .lt('created_at', today.toISOString()),
    supabase
      .from('products')
      .select('*')
      .eq('shop_id', shop?.id)
      .eq('archived', false),
    supabase
      .from('customers')
      .select('*')
      .eq('shop_id', shop?.id),
    supabase
      .from('expenses')
      .select('*')
      .eq('shop_id', shop?.id)
      .gte('expense_date', today.toISOString()),
  ]);

  const sales = salesRes.data;
  const yesterdaySales = yesterdayRes.data;
  const products = productsRes.data;
  const customers = customersRes.data;
  const expenses = expensesRes.data;

  const salesToday = sales || [];
  const todayTotal = salesToday.reduce((sum: number, s: Sale) => sum + Number(s.total_amount || 0), 0);
  const salesCount = salesToday.length;
  const avgSale = salesCount > 0 ? todayTotal / salesCount : 0;

  const yesterdayTotal = (yesterdaySales || []).reduce((sum: number, s: any) => sum + Number(s.total_amount || 0), 0);
  const trend = yesterdayTotal > 0 ? Math.round(((todayTotal - yesterdayTotal) / yesterdayTotal) * 100) : null;

  const dueCustomers = (customers || []).filter((c: Customer) => Number(c.balance_due || 0) > 0);
  const dueTotal = dueCustomers.reduce((sum: number, c: Customer) => sum + Number(c.balance_due || 0), 0);

  const todayExpenses = expenses || [];
  const todayExpensesTotal = todayExpenses.reduce((sum: number, e: Expense) => sum + Number(e.amount || 0), 0);

  const inStock = products || [];
  const categoryCount = new Set(inStock.map((p: Product) => p.category).filter(Boolean)).size;
  const lowStock = inStock.filter((p: Product) => Number(p.stock_qty || 0) <= 5).length;

  const recentSales = salesToday.slice(0, 5);
  const hour = today.getHours();
  const greeting = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const ownerName = user.name || 'there';

  return (
    <AppShell title={shop?.name || 'My Shop'} subtitle={`Good ${greeting}, ${ownerName}`}>
      {/* Today's Sales Hero */}
      <section className="bg-primary text-on-primary rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-primary">Today&apos;s sales</span>
            <p className="font-display text-display-lg-mobile md:text-display-lg text-on-primary tabular-nums">{formatTaka(todayTotal)}</p>
          </div>
          {trend !== null && (
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-accent text-on-accent font-label text-label-sm">
              {trend >= 0 ? <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
              <span className="tabular-nums">{trend >= 0 ? '+' : ''}{trend}%</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-on-primary/20">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <ShoppingBag className="w-4 h-4 text-on-primary shrink-0" aria-hidden="true" />
            <span className="font-body text-body-sm text-on-primary tabular-nums truncate">
              {salesCount} {salesCount === 1 ? 'sale' : 'sales'} · Avg {formatTaka(avgSale)}
            </span>
          </div>
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-surface text-primary font-label text-label-md hover:bg-primary-container transition-colors duration-state-change shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New sale</span>
          </Link>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-3 gap-gutter-sm">
        <Link href="/products/new" className="flex items-center justify-center gap-gutter-xs bg-surface border border-outline-variant hover:border-outline rounded-lg py-gutter-md px-gutter-sm text-on-surface font-label text-label-md transition-colors duration-state-change">
          <Plus className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>Product</span>
        </Link>
        <Link href="/expenses" className="flex items-center justify-center gap-gutter-xs bg-surface border border-outline-variant hover:border-outline rounded-lg py-gutter-md px-gutter-sm text-on-surface font-label text-label-md transition-colors duration-state-change">
          <ReceiptText className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>Expense</span>
        </Link>
        <Link href="/customers" className="flex items-center justify-center gap-gutter-xs bg-surface border border-outline-variant hover:border-outline rounded-lg py-gutter-md px-gutter-sm text-on-surface font-label text-label-md transition-colors duration-state-change">
          <Users className="w-4 h-4 text-on-accent-container shrink-0" aria-hidden="true" />
          <span>Customers</span>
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
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(dueTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{dueCustomers.length} customers</p>
          </div>
        </Link>

        <Link href="/expenses" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">Expenses</h2>
            <CreditCard className="w-4 h-4 text-primary" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{formatTaka(todayExpensesTotal)}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs tabular-nums">{todayExpenses.length} entries today</p>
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
            <p className="font-headline text-headline-md text-on-surface tabular-nums">{inStock.length}</p>
            <p className="font-body text-body-sm text-on-accent-container mt-gutter-xs tabular-nums">{categoryCount} categories</p>
          </div>
        </Link>

        <Link href="/products?filter=low" className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full hover:border-outline transition-colors duration-state-change">
          <header className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">Low stock</h2>
            <AlertTriangle className="w-4 h-4 text-error" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-headline-md text-error tabular-nums">{lowStock}</p>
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

        {recentSales.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg text-center py-8">
            <p className="font-semibold text-on-surface">Your sales will show up here</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">Create your first sale to get started.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {recentSales.map((sale: Sale) => {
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
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                        {sale.item_count || 0} items · {formatTime(sale.created_at)}
                      </span>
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
    </AppShell>
  );
}