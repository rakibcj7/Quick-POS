import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Package, Wallet, ReceiptText } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import SyncPill from '@/components/SyncPill';

type Product = { stock_qty: number; archived: boolean; sell_price: number; unit: string; category: string; name: string; id: string };
type Customer = { balance_due: number; id: string };
type Expense = { amount: number; expense_date: string; id: string };
type Sale = { total_amount: number; created_at: string; item_count: number; customer_name: string; payment_status: string; id: string };

function formatTaka(amount: number): string {
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT' }).format(amount);
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;

  if (!userId) {
    redirect('/login');
  }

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

  const { data: sales } = await supabase
    .from('sales')
    .select('*')
    .eq('shop_id', shop?.id)
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false });

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('shop_id', shop?.id)
    .eq('archived', false);

  const { data: customers } = await supabase
    .from('customers')
    .select('*')
    .eq('shop_id', shop?.id);

  const { data: expenses } = await supabase
    .from('expenses')
    .select('*')
    .eq('shop_id', shop?.id)
    .gte('expense_date', today.toISOString());

  const todayTotal = sales?.reduce((sum: number, s: Sale) => sum + Number(s.total_amount || 0), 0) || 0;
  const dueTotal = customers?.reduce((sum: number, c: Customer) => sum + Number(c.balance_due || 0), 0) || 0;
  const todayExpenses = expenses?.reduce((sum: number, e: Expense) => sum + Number(e.amount || 0), 0) || 0;
  const lowStock = products?.filter((p: Product) => Number(p.stock_qty || 0) <= 5).length || 0;
  const recentSales = sales?.slice(0, 5) || [];

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">
            Good {today.getHours() < 12 ? 'morning' : today.getHours() < 18 ? 'afternoon' : 'evening'}{shop?.name ? `, ${shop.name}` : ''}
          </h1>
          <p className="text-sm text-gray-500 truncate mt-0.5">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <SyncPill />
          <a href="/settings" className="p-2 text-gray-600 hover:text-black rounded-lg transition-colors" aria-label="Settings">
            ⚙️
          </a>
        </div>
      </div>

      <section className="dashboard-hero">
        <div className="relative z-10">
          <p className="text-red-100 text-sm font-medium">Today's sales</p>
          <div className="mt-2 text-3xl font-bold tracking-tight">{formatTaka(todayTotal)}</div>
          <p className="mt-2 text-sm text-red-100">{recentSales.length} {recentSales.length === 1 ? 'transaction' : 'transactions'} recorded</p>
          <Link href="/sales/new" className="hero-action mt-5 inline-flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700">
            <span>+</span> New sale
          </Link>
        </div>
        <div className="hero-decoration" style={{ opacity: 0.1 }}>
          <ReceiptText size={110} strokeWidth={1} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-700 text-sm font-medium">Outstanding dues</p>
              <div className="mt-1 text-xl font-bold">{formatTaka(dueTotal)}</div>
            </div>
            <ArrowDownRight className="w-6 h-6 text-amber-500" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-900 text-sm font-medium">Expenses today</p>
              <div className="mt-1 text-xl font-bold">{formatTaka(todayExpenses)}</div>
            </div>
            <ArrowUpRight className="w-6 h-6 text-gray-500" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-700 text-sm font-medium">Products in stock</p>
              <div className="mt-1 text-xl font-bold">{products?.length || 0}</div>
            </div>
            <Package className="w-6 h-6 text-blue-500" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-600 text-sm font-medium">Low stock</p>
              <div className="mt-1 text-xl font-bold">{lowStock}</div>
            </div>
            <Wallet className="w-6 h-6 text-red-500" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2 rounded-full bg-red-500" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping"></span>
          </span>
          <span className="text-sm font-medium text-gray-900">{shop?.sync_status === 'pending' ? 'Waiting for backup' : 'All backed up'}</span>
        </div>
        <a href="/settings" className="text-sm font-medium text-red-600 hover:underline">Check data status ›</a>
      </div>

      <section className="mt-7">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-900">Recent sales</h2>
          <Link href="/sales" className="text-sm font-medium text-red-600 hover:underline">View all</Link>
        </div>
        {recentSales.length === 0 ? (
          <div className="p-3 rounded-xl border border-gray-200 bg-white text-center py-8 mt-3">
            <p className="font-semibold text-gray-900">Your sales will show up here</p>
            <p className="text-sm text-gray-500 mt-1">Create your first sale to get started.</p>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {recentSales.map((sale: Sale) => (
              <Link key={sale.id} href={`/sales/${sale.id}`} className="block p-3 rounded-lg border border-gray-200 bg-white hover:border-red-200 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-gray-900">{sale.customer_name || 'Walking Customer'}</strong>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(sale.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {sale.item_count || 0} items
                    </p>
                  </div>
                  <div className="text-right">
                    <strong className="block text-gray-900">{formatTaka(Number(sale.total_amount || 0))}</strong>
                    <small className={sale.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}>
                      {sale.payment_status}
                    </small>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
