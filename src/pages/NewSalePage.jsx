import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCustomers } from '../hooks/useCustomers';
import { useSales } from '../hooks/useSales';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import { formatTaka } from '../utils/format';

export default function NewSalePage() {
  const navigate = useNavigate();
  const { products, searchProducts } = useProducts();
  const { customers } = useCustomers();
  const { createSale } = useSales();
  const { addToast, refreshPendingCount } = useApp();
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [category, setCategory] = useState('All');
  const categories = useMemo(() => ['All', ...new Set(products.map(p => p.category || 'General'))], [products]);
  const visibleProducts = searchProducts(q).filter(p => category === 'All' || (p.category || 'General') === category);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const paid = Math.min(total, Math.max(0, Number(amountPaid) || 0));
  const due = total - paid;

  const setQuantity = (product, delta) => { if (!product) return; setCart(current => {
    const existing = current.find(item => item.productId === product.id);
    const quantity = (existing?.quantity || 0) + delta;
    if (quantity <= 0) return current.filter(item => item.productId !== product.id);
    if (quantity > Number(product.stockQty || 0)) {
      addToast(`Only ${product.stockQty} ${product.unit || 'items'} available`, 'error');
      return current;
    }
    if (!existing) return [...current, { productId: product.id, name: product.name, price: Number(product.sellPrice || 0), quantity }];
    return current.map(item => item.productId === product.id ? { ...item, quantity } : item);
    }); };
  const submit = () => {
    if (!cart.length) return addToast('Add at least one item to the sale', 'error');
    try {
      createSale({ items: cart, customerId: customerId || null, amountPaid: paid });
      refreshPendingCount();
      addToast('Sale saved on this device', 'success');
      navigate('/sales');
    } catch (error) { addToast(error.message, 'error'); }
  };

  return <div className="page-container sale-page">
    <PageHeader title="New sale" subtitle="Add items and collect payment" backTo="/sales" />
    <div className="sale-layout">
      <section className="min-w-0">
        <label className="search-box"><Search size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products or scan barcode" autoFocus /></label>
        {categories.length > 2 && <div className="category-strip">{categories.map(item => <button key={item} className={`category-chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}</div>}
        <div className="product-grid mt-3">{visibleProducts.map(product => {
          const inCart = cart.find(item => item.productId === product.id)?.quantity || 0;
          const out = Number(product.stockQty || 0) <= 0;
          return <button key={product.id} disabled={out || inCart >= Number(product.stockQty || 0)} onClick={() => setQuantity(product, 1)} className={`product-tile ${out ? 'opacity-50' : ''}`}><span className="block min-w-0"><strong className="block truncate">{product.name}</strong><small>{product.category || 'General'} · {Math.max(0, Number(product.stockQty || 0) - inCart)} {product.unit || 'pcs'} left</small></span><span className="product-tile-bottom"><b>{formatTaka(product.sellPrice)}</b><span className={`add-product ${inCart ? 'added' : ''}`}>{inCart || <Plus size={16} />}</span></span></button>;
        })}</div>
        {visibleProducts.length === 0 && <div className="empty-panel mt-3">No matching products. <Link to="/products/new">Add a product</Link></div>}
      </section>
      <aside className="cart-panel">
        <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Current sale</h2><p className="text-xs text-gray-500 mt-0.5">{cart.reduce((n, item) => n + item.quantity, 0)} items</p></div><button className="text-sm text-primary-700 font-semibold" onClick={() => setCart([])} disabled={!cart.length}>Clear</button></div>
        {cart.length === 0 ? <div className="cart-empty"><span>＋</span><strong>Your sale is empty</strong><small>Choose products to add them</small></div> : <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.productId}><div className="min-w-0 flex-1"><strong className="block truncate">{item.name}</strong><small>{formatTaka(item.price)} each</small></div><div className="quantity-control"><button aria-label={`Remove one ${item.name}`} onClick={() => setQuantity(products.find(p => p.id === item.productId), -1)}><Minus size={14} /></button><span>{item.quantity}</span><button aria-label={`Add one ${item.name}`} onClick={() => setQuantity(products.find(p => p.id === item.productId), 1)}><Plus size={14} /></button></div><strong className="cart-line-total">{formatTaka(item.price * item.quantity)}</strong><button className="remove-line" aria-label={`Remove ${item.name}`} onClick={() => setCart(items => items.filter(line => line.productId !== item.productId))}><Trash2 size={15} /></button></div>)}</div>}
        <div className="cart-form"><label className="label" htmlFor="customer">Customer</label><select id="customer" className="input-field" value={customerId} onChange={e => setCustomerId(e.target.value)}><option value="">Walk-in customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ''}</option>)}</select><label className="label mt-4" htmlFor="paid">Amount received</label><input id="paid" type="number" min="0" max={total} step="any" className="input-field" placeholder="0.00" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} /><div className="money-row mt-4"><span>Subtotal</span><strong>{formatTaka(total)}</strong></div><div className="money-row"><span>Due</span><strong className={due > 0 ? 'text-amber-700' : 'text-emerald-700'}>{formatTaka(due)}</strong></div><button onClick={submit} disabled={!cart.length} className="btn-primary w-full mt-4">Complete sale <span className="ml-auto">{formatTaka(total)}</span></button><p className="text-[11px] text-center text-gray-500 mt-2">Saved offline on this device</p></div>
      </aside>
    </div>
  </div>;
}
