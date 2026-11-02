import React, { useState } from 'react';
import { useSales } from '../hooks/useSales';
import { useProducts } from '../hooks/useProducts';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';

export default function SalesPage() {
  const { sales, loading, getFilteredSales } = useSales();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const list = (start || end) ? getFilteredSales(start, end) : sales;
  return (
    <div className="p-4">
      <PageHeader title="Sales" action={<a href="/sales/new" className="bg-red-600 text-white px-3 py-1 rounded">+ New Sale</a>} />
      <div className="flex gap-2 mb-3">
        <input type="date" className="border p-2 rounded" value={start} onChange={e=>setStart(e.target.value)} />
        <input type="date" className="border p-2 rounded" value={end} onChange={e=>setEnd(e.target.value)} />
      </div>
      {loading ? <p>Loading...</p> : list.length === 0 ? <EmptyState message="No sales" /> : (
        <div className="space-y-2">
          {list.map(s => (
            <Card key={s.id}>
              <a href={`/sales/${s.id}`} className="flex justify-between">
                <div>
                  <div className="font-semibold">{s.customerName}</div>
                  <div className="text-sm text-gray-600">{new Date(s.createdAt).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">৳{s.totalAmount}</div>
                  <div className="text-xs text-gray-500">{s.paymentStatus}</div>
                </div>
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
