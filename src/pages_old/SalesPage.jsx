import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import { useSales } from '../hooks/useSales';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { formatTaka } from '../utils/format';

export default function SalesPage() {
  const { sales, loading, getFilteredSales } = useSales();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const list = start || end ? getFilteredSales(start, end) : sales;
  return <div className="page-container">
    <PageHeader title="Sales" subtitle={`${sales.length} transactions`} action={<Link to="/sales/new" className="btn-primary !py-2.5 !px-3 text-sm">+ New sale</Link>} />
    <div className="flex flex-wrap gap-3 mb-4"><label className="text-xs text-gray-500">From<input type="date" className="input-field !w-auto !py-2 !px-3 mt-1" value={start} onChange={e => setStart(e.target.value)} /></label><label className="text-xs text-gray-500">To<input type="date" className="input-field !w-auto !py-2 !px-3 mt-1" value={end} onChange={e => setEnd(e.target.value)} /></label></div>
    {loading ? <div className="py-10 text-center text-gray-500">Loading sales…</div> : list.length === 0 ? <EmptyState message="No sales in this date range" /> : <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{list.map(sale => <Link key={sale.id} to={`/sales/${sale.id}`} className="list-row"><span className="list-icon"><ReceiptText size={18} /></span><span className="flex-1 min-w-0"><strong className="block truncate">{sale.customerName || 'Walking Customer'}</strong><small>{new Date(sale.createdAt).toLocaleString()} · {sale.itemCount || 0} items</small></span><span className="text-right"><strong className="block">{formatTaka(sale.totalAmount)}</strong><small className={sale.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}>{sale.paymentStatus}</small></span></Link>)}</div>}
  </div>;
}
