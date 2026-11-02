import React, { useState } from 'react';
import { useProducts } from '../hooks/useProducts';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import SearchBar from '../components/SearchBar';
import EmptyState from '../components/EmptyState';

export default function ProductsPage() {
  const { products, loading, searchProducts, archiveProduct } = useProducts();
  const [q, setQ] = useState('');
  const list = searchProducts(q);
  return (
    <div className="p-4">
      <PageHeader title="Products" action={<a href="/products/new" className="bg-red-600 text-white px-3 py-1 rounded">+ Add</a>} />
      <SearchBar value={q} onChange={setQ} />
      {loading ? <p>Loading...</p> : list.length === 0 ? <EmptyState message="No products" /> : (
        <div className="space-y-2 mt-3">
          {list.map(p => (
            <Card key={p.id}>
              <div className="flex justify-between">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-sm text-gray-600">Stock: {p.stockQty} {p.unit} • Sell: ৳{p.sellPrice}</div>
                </div>
                <div className="flex gap-2">
                  <a href={`/products/${p.id}/edit`} className="text-blue-600 text-sm">Edit</a>
                  <button onClick={() => archiveProduct(p.id)} className="text-red-600 text-sm">Archive</button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
