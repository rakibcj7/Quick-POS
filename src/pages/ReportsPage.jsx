import React, { useState } from 'react';
import { useSales } from '../hooks/useSales';
import { useExpenses } from '../hooks/useExpenses';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function ReportsPage() {
  const { getFilteredSales } = useSales();
  const { getFilteredExpenses, getTotalExpenses } = useExpenses();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const sales = getFilteredSales(start, end);
  const expenses = getFilteredExpenses(start, end);
  const salesTotal = sales.reduce((s, x) => s + (x.totalAmount || 0), 0);
  const expTotal = getTotalExpenses(start, end);
  return (
    <div className="p-4">
      <PageHeader title="Reports" />
      <div className="flex gap-2 mb-3">
        <input type="date" className="border p-2 rounded" value={start} onChange={e=>setStart(e.target.value)} />
        <input type="date" className="border p-2 rounded" value={end} onChange={e=>setEnd(e.target.value)} />
      </div>
      <Card><div>Sales: ৳{salesTotal} ({sales.length})</div></Card>
      <Card className="mt-2"><div>Expenses: ৳{expTotal} ({expenses.length})</div></Card>
      <Card className="mt-2"><div>Net: ৳{salesTotal - expTotal}</div></Card>
    </div>
  );
}
