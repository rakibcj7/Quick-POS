import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Package, Plus, ReceiptText, Wallet } from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useSales } from '../hooks/useSales';
import { useExpenses } from '../hooks/useExpenses';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import { formatTaka } from '../utils/format';

export default function DashboardPage() {
  const { products, lowStockProducts } = useProducts();
  const { sales, getTodaySales } = useSales();
  const { getTotalExpenses } = useExpenses();
  const { customers } = useCustomers();
  const { shop, pendingCount } = useApp();
  const today = getTodaySales();
  const todayTotal = today.reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0);
  const dueTotal = customers.reduce((sum, customer) => sum + Number(customer.balanceDue || 0), 0);
  const recentSales = sales.slice(0, 5);

  return (
    <div className="page-container">
      <PageHeader title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}${shop?.name ? `, ${shop.name}` : ''}`} subtitle={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} />
      <section className="dashboard-hero">
        <div className="relative z-10">
          <p className="text-red-100 text-sm font-medium">Today's sales</p>
          <div className="mt-2 text-3xl font-bold tracking-tight">{formatTaka(todayTotal)}</div>
          <p className="mt-2 text-sm text-red-100">{today.length} {today.length === 1 ? 'transaction' : 'transactions'} recorded</p>
          <Link to="/sales/new" className="hero-action mt-5"><Plus size={17} /> New sale</Link>
        </div>
        <div className="hero-decoration"><ReceiptText size={110} strokeWidth={1} /></div>
      </section>
      <div className="grid grid-cols-2 gap-3 mt-4">
        <StatCard label="Outstanding dues" value={formatTaka(dueTotal)} icon={ArrowDownRight} color="text-amber-700" />
        <StatCard label="Expenses today" value={formatTaka(getTotalExpenses())} icon={ArrowUpRight} color="text-gray-900" />
        <StatCard label="Products in stock" value={products.length} icon={Package} color="text-blue-700" />
        <StatCard label="Low stock" value={lowStockProducts.length} icon={Wallet} color="text-primary-700" />
      </div>
      {pendingCount > 0 && <Link to="/settings" className="pending-banner mt-4"><span className="pending-dot" /><span className="min-w-0"><strong>{pendingCount} {pendingCount === 1 ? 'record' : 'records'} waiting for backup</strong><small>Tap to check your data status</small></span><span className="ml-auto text-lg">›</span></Link>}
      <section className="mt-7">
        <div className="section-heading"><h2>Recent sales</h2><Link to="/sales">View all</Link></div>
        {recentSales.length === 0 ? <Card className="mt-3 text-center py-7"><p className="font-semibold">Your sales will show up here</p><p className="text-sm text-gray-500 mt-1">Create your first sale to get started.</p></Card> : <div className="mt-3 space-y-2">{recentSales.map(sale => <Link key={sale.id} to={`/sales/${sale.id}`} className="list-row"><span className="list-icon"><ReceiptText size={18} /></span><span className="min-w-0 flex-1"><strong className="block truncate">{sale.customerName || 'Walking Customer'}</strong><small>{new Date(sale.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {sale.itemCount || 0} items</small></span><span className="text-right"><strong className="block">{formatTaka(sale.totalAmount)}</strong><small className={sale.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}>{sale.paymentStatus}</small></span></Link>)}</div>}
      </section>
      {lowStockProducts.length > 0 && <section className="mt-7"><div className="section-heading"><h2>Needs restocking</h2><Link to="/products">Inventory</Link></div><div className="mt-3 space-y-2">{lowStockProducts.slice(0, 3).map(product => <Link key={product.id} to={`/products/${product.id}/edit`} className="list-row"><span className="list-icon list-icon-warn"><Package size={18} /></span><span className="flex-1 min-w-0"><strong className="block truncate">{product.name}</strong><small>{product.category || 'General'}</small></span><span className="stock-alert">{product.stockQty} left</span></Link>)}</div></section>}
    </div>
  );
}
