import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, PackagePlus, Search, Archive } from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { formatTaka } from '../utils/format';

export default function ProductsPage() {
  const { products, loading, searchProducts, archiveProduct } = useProducts();
  const { addToast } = useApp();
  const [q, setQ] = useState('');
  const list = searchProducts(q);
  const archive = product => { archiveProduct(product.id); addToast(`${product.name} archived`, 'success'); };
  return <div className="page-container">
    <PageHeader title="Products" subtitle={`${products.length} active products`} action={<Link to="/products/new" className="btn-primary !py-2.5 !px-3 text-sm"><PackagePlus size={17} /> Add product</Link>} />
    <label className="search-box"><Search size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, category or barcode" /></label>
    {loading ? <div className="py-10 text-center text-gray-500">Loading inventory…</div> : list.length === 0 ? <div className="mt-5"><EmptyState message={q ? 'No matching products' : 'No products yet'} /></div> : <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">{list.map(product => {
      const low = Number(product.stockQty || 0) <= Number(product.lowStockThreshold ?? 5);
      return <article key={product.id} className="list-row !p-4"><span className="list-icon"><PackagePlus size={19} /></span><div className="min-w-0 flex-1"><strong className="block truncate">{product.name}</strong><small>{product.category || 'General'} · {formatTaka(product.sellPrice)} per {product.unit || 'pcs'}</small><div className="mt-2 flex items-center gap-2"><span className={`text-xs font-semibold ${low ? 'text-amber-700' : 'text-gray-600'}`}>{product.stockQty} {product.unit || 'pcs'} in stock</span>{low && <span className="stock-alert !px-2 !py-1">Low stock</span>}</div></div><div className="flex flex-col gap-2"><Link className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:text-primary-700" to={`/products/${product.id}/edit`} aria-label={`Edit ${product.name}`}><Edit2 size={16} /></Link><button className="p-2 rounded-lg bg-gray-50 text-gray-500 hover:text-primary-700" onClick={() => archive(product)} aria-label={`Archive ${product.name}`}><Archive size={16} /></button></div></article>;
    })}</div>}
  </div>;
}
