import React from 'react';
import { useProducts } from '../hooks/useProducts';
import { useSales } from '../hooks/useSales';
import { useExpenses } from '../hooks/useExpenses';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';

export default function DashboardPage() {
  const { products, lowStockProducts } = useProducts();
  const { getTodaySales } = useSales();
  const { getTotalExpenses } = useExpenses();
  const { pendingCount } = useApp();
  const today = getTodaySales();
  const todayTotal = today.reduce((s, x) => s + (x.totalAmount || 0), 0);
  return (
    <div className="p-4">
      <PageHeader title="Dashboard" />
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Today Sales" value={`৳${todayTotal}`} />
        <StatCard label="Products" value={products.length} />
        <StatCard label="Low Stock" value={lowStockProducts.length} />
        <StatCard label="Pending Sync" value={pendingCount} />
      </div>
      <Card className="mt-4">
        <div>Today's expenses: ৳{getTotalExpenses()}</div>
      </Card>
    </div>
  );
}
