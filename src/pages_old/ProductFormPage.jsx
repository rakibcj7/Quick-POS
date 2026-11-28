import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getProduct, addProduct, updateProduct } = useProducts();
  const { addToast } = useApp();
  const existing = id ? getProduct(id) : null;
  const [form, setForm] = useState(existing || { name: '', category: 'General', buyPrice: 0, sellPrice: 0, stockQty: 0, unit: 'pcs', barcode: '' });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (id) updateProduct(id, form); else addProduct(form);
    addToast('Saved', 'success');
    navigate('/products');
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <PageHeader title={id ? 'Edit Product' : 'New Product'} />
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full border p-2 rounded" placeholder="Name" value={form.name} onChange={e=>set('name', e.target.value)} />
          <input className="w-full border p-2 rounded" placeholder="Category" value={form.category} onChange={e=>set('category', e.target.value)} />
          <input type="number" className="w-full border p-2 rounded" placeholder="Buy price" value={form.buyPrice} onChange={e=>set('buyPrice', e.target.value)} />
          <input type="number" className="w-full border p-2 rounded" placeholder="Sell price" value={form.sellPrice} onChange={e=>set('sellPrice', e.target.value)} />
          <input type="number" className="w-full border p-2 rounded" placeholder="Stock qty" value={form.stockQty} onChange={e=>set('stockQty', e.target.value)} />
          <label className="block text-sm font-medium text-gray-700">Sell and stock unit<select className="w-full border p-2 rounded mt-1" value={form.unit || 'pcs'} onChange={e=>set('unit', e.target.value)}><option value="pcs">Pieces (pcs)</option><option value="kg">Kilograms (kg)</option></select></label>
          <input className="w-full border p-2 rounded" placeholder="Barcode" value={form.barcode} onChange={e=>set('barcode', e.target.value)} />
          <button className="bg-red-600 text-white px-4 py-2 rounded w-full">Save</button>
        </form>
      </Card>
    </div>
  );
}
