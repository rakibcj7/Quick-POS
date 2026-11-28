import React, { useState } from 'react';
import { useSales } from '../hooks/useSales';
import { useExpenses } from '../hooks/useExpenses';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import { formatTaka } from '../utils/format';

export default function ReportsPage() {
  const { getFilteredSales } = useSales();
  const { getFilteredExpenses, getTotalExpenses } = useExpenses();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const sales = getFilteredSales(start, end);
  const expenses = getFilteredExpenses(start, end);
  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0);
  const expenseTotal = getTotalExpenses(start, end);
  return <div className="page-container">
    <PageHeader title="Reports" subtitle="Sales and expense summary" />
    <div className="flex flex-wrap gap-3 mb-4"><label className="text-xs text-gray-500">From<input type="date" className="input-field !w-auto !py-2 !px-3 mt-1" value={start} onChange={e => setStart(e.target.value)} /></label><label className="text-xs text-gray-500">To<input type="date" className="input-field !w-auto !py-2 !px-3 mt-1" value={end} onChange={e => setEnd(e.target.value)} /></label></div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><Card><div className="text-xs text-gray-500">Gross sales · {sales.length} transactions</div><div className="text-xl font-bold mt-2">{formatTaka(salesTotal)}</div></Card><Card><div className="text-xs text-gray-500">Expenses · {expenses.length} entries</div><div className="text-xl font-bold mt-2">{formatTaka(expenseTotal)}</div></Card><Card><div className="text-xs text-gray-500">Sales less expenses</div><div className={`text-xl font-bold mt-2 ${salesTotal - expenseTotal < 0 ? 'text-primary-700' : 'text-emerald-700'}`}>{formatTaka(salesTotal - expenseTotal)}</div></Card></div>
  </div>;
}
