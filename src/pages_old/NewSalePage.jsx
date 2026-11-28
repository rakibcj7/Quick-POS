import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCustomers } from '../hooks/useCustomers';
import { useSales } from '../hooks/useSales';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import { formatTaka } from '../utils/format';

const isWeightProduct = product => /^(kg|kgs|kilogram|kilograms)$/i.test(String(product?.unit || '').trim());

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
  const [payments, setPayments] = useState([{ method: 'cash', amount: '' }]);
  const [category, setCategory] = useState('All');
  const categories = useMemo(() => ['All', ...new Set(products.map(p => p.category || 'General'))], [products]);
  const visibleProducts = searchProducts(q).filter(p => category === 'All' || (p.category || 'General') === category);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const splitPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const paidInput = Number(amountPaid) || 0;
  const hasSplitPayment = payments.length > 1 || payments.some(payment => payment.amount !== '');
  const paid = Math.min(total, Math.max(0, hasSplitPayment ? splitPaid : paidInput));
  const due = total - paid;

  const changeQuantity = (product, delta) => {
    if (!product) return;
    setCart(current => {
      const existing = current.find(item => item.productId === product.id);
      const quantity = Math.round(((existing?.quantity || 0) + delta) * 1000) / 1000;
      if (quantity <= 0) return current.filter(item => item.productId !== product.id);
      if (quantity > Number(product.stockQty || 0)) {
        addToast(`Only ${product.stockQty} ${product.unit || 'pcs'} available`, 'error');
        return current;
      }
      if (!existing) return [...current, { productId: product.id, name: product.name, price: Number(product.sellPrice || 0), quantity, unit: product.unit || 'pcs' }];
      return current.map(item => item.productId === product.id ? { ...item, quantity } : item);
    });
  };
  const setWeight = (product, value) => {
    const quantity = Number(value);
    if (!value || !Number.isFinite(quantity) || quantity <= 0) {
      setCart(current => current.filter(item => item.productId !== product.id));
      return;
    }
    if (quantity > Number(product.stockQty || 0)) {
      addToast(`Only ${product.stockQty} kg available`, 'error');
      return;
    }
    setCart(current => {
      const line = { productId: product.id, name: product.name, price: Number(product.sellPrice || 0), quantity, unit: product.unit || 'kg' };
      return current.some(item => item.productId === product.id)
        ? current.map(item => item.productId === product.id ? line : item)
        : [...current, line];
    });
  };
  const updatePayment = (index, key, value) => setPayments(current => current.map((payment, i) => i === index ? { ...payment, [key]: value } : payment));
  const submit = () => {
    if (!cart.length) return addToast('Add at least one item to the sale', 'error');
    try {
      createSale({ items: cart, customerId: customerId || null, amountPaid: paid, payments: hasSplitPayment ? payments.filter(p => Number(p.amount) > 0) : [] });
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
          const line = cart.find(item => item.productId === product.id);
          const inCart = line?.quantity || 0;
          const out = Number(product.stockQty || 0) <= 0;
          const byWeight = isWeightProduct(product);
          return <article key={product.id} className={`product-tile ${out ? 'opacity-50' : ''}`}><button disabled={out} onClick={() => !byWeight && changeQuantity(product, 1)} className="text-left block w-full"><span className="block min-w-0"><strong className="block truncate">{product.name}</strong><small>{product.category || 'General'} · {Math.max(0, Number(product.stockQty || 0) - inCart)} {product.unit || 'pcs'} left</small></span><span className="product-tile-bottom"><b>{formatTaka(product.sellPrice)} / {product.unit || 'pcs'}</b>{!byWeight && <span className={`add-product ${inCart ? 'added' : ''}`}>{inCart || <Plus size={16} />}</span>}</span></button>{byWeight && <label className="weight-entry"><span>Weight (kg)</span><input aria-label={`${product.name} weight in kilograms`} type="number" min="0" max={product.stockQty} step="0.001" inputMode="decimal" placeholder="Enter kg" value={line?.quantity || ''} onChange={e => setWeight(product, e.target.value)} /></label>}</article>;
        })}</div>
        {visibleProducts.length === 0 && <div className="empty-panel mt-3">No matching products. <Link to="/products/new">Add a product</Link></div>}
      </section>
      <aside className="cart-panel">
        <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Current sale</h2><p className="text-xs text-gray-500 mt-0.5">{cart.reduce((n, item) => n + item.quantity, 0).toLocaleString()} total units</p></div><button className="text-sm text-primary-700 font-semibold" onClick={() => setCart([])} disabled={!cart.length}>Clear</button></div>
        {cart.length === 0 ? <div className="cart-empty"><span>＋</span><strong>Your sale is empty</strong><small>Choose products to add them</small></div> : <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.productId}><div className="min-w-0 flex-1"><strong className="block truncate">{item.name}</strong><small>{formatTaka(item.price)} per {item.unit} · {item.quantity} {item.unit}</small></div>{!isWeightProduct(item) && <div className="quantity-control"><button aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(products.find(p => p.id === item.productId), -1)}><Minus size={14} /></button><span>{item.quantity}</span><button aria-label={`Add one ${item.name}`} onClick={() => changeQuantity(products.find(p => p.id === item.productId), 1)}><Plus size={14} /></button></div>}<strong className="cart-line-total">{formatTaka(item.price * item.quantity)}</strong><button className="remove-line" aria-label={`Remove ${item.name}`} onClick={() => setCart(items => items.filter(line => line.productId !== item.productId))}><Trash2 size={15} /></button></div>)}</div>}
        <div className="cart-form"><label className="label" htmlFor="customer">Customer</label><select id="customer" className="input-field" value={customerId} onChange={e => setCustomerId(e.target.value)}><option value="">Walk-in customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ''}</option>)}</select>
          {payments.length === 1 && !hasSplitPayment ? <><label className="label mt-4" htmlFor="paid">Amount received</label><input id="paid" type="number" min="0" max={total} step="any" className="input-field" placeholder="0.00" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} /><button type="button" className="split-toggle" onClick={() => { setAmountPaid(''); setPayments([{ method: 'cash', amount: '' }, { method: 'card', amount: '' }]); }}>Split payment across methods</button></> : <div className="split-payment"><div className="flex items-center justify-between"><strong className="text-sm">Split payment</strong><button type="button" className="text-xs text-primary-700 font-semibold" onClick={() => setPayments(current => [...current, { method: 'cash', amount: '' }])}>+ Add method</button></div>{payments.map((payment, index) => <div className="payment-row" key={index}><select className="input-field" aria-label="Payment method" value={payment.method} onChange={e => updatePayment(index, 'method', e.target.value)}><option value="cash">Cash</option><option value="card">Card</option><option value="bank">Bank transfer</option><option value="mobile">Mobile wallet</option></select><input className="input-field" aria-label={`${payment.method} payment amount`} type="number" min="0" step="any" placeholder="Amount" value={payment.amount} onChange={e => updatePayment(index, 'amount', e.target.value)} />{payments.length > 1 && <button type="button" aria-label="Remove payment method" onClick={() => setPayments(current => current.filter((_, i) => i !== index))}>×</button>}</div>)}<button type="button" className="split-toggle" onClick={() => { setPayments([{ method: 'cash', amount: '' }]); setAmountPaid(''); }}>Use one payment method</button><p className="payment-summary">Received {formatTaka(splitPaid)} of {formatTaka(total)}</p></div>}
          <div className="money-row mt-4"><span>Subtotal</span><strong>{formatTaka(total)}</strong></div><div className="money-row"><span>Due</span><strong className={due > 0 ? 'text-amber-700' : 'text-emerald-700'}>{formatTaka(due)}</strong></div><button onClick={submit} disabled={!cart.length} className="btn-primary w-full mt-4">Complete sale <span className="ml-auto">{formatTaka(total)}</span></button><p className="text-[11px] text-center text-gray-500 mt-2">Saved offline on this device</p>
        </div>
      </aside>
    </div>
  </div>;
}
