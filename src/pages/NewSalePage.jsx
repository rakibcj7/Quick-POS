import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCustomers } from '../hooks/useCustomers';
import { useSales } from '../hooks/useSales';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import SearchBar from '../components/SearchBar';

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

  const add = (p) => {
    setCart(c => {
      const idx = c.findIndex(x => x.productId === p.id);
      if (idx >= 0) { const n = [...c]; n[idx].quantity += 1; return n; }
      return [...c, { productId: p.id, name: p.name, price: p.sellPrice, quantity: 1 }];
    });
  };

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const submit = () => {
    if (cart.length === 0) return;
    try {
      createSale({ items: cart, customerId: customerId || null, amountPaid: Number(amountPaid) || 0 });
      refreshPendingCount();
      addToast('Sale created', 'success');
      navigate('/sales');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="p-4">
      <PageHeader title="New Sale" />
      <SearchBar value={q} onChange={setQ} />
      <div className="grid grid-cols-2 gap-2 mt-3">
        {searchProducts(q).map(p => (
          <Card key={p.id} onClick={() => add(p)}>
            <div className="font-semibold">{p.name}</div>
            <div className="text-sm">৳{p.sellPrice} • Stock {p.stockQty}</div>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <h3 className="font-semibold">Cart</h3>
        {cart.map((i, idx) => (
          <div key={idx} className="flex justify-between">
            <span>{i.name} x{i.quantity}</span>
            <span>৳{i.price * i.quantity}</span>
          </div>
        ))}
        <div className="font-semibold mt-2">Total: ৳{total}</div>
        <select className="w-full border p-2 rounded mt-2" value={customerId} onChange={e=>setCustomerId(e.target.value)}>
          <option value="">Walking Customer</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="number" className="w-full border p-2 rounded mt-2" placeholder="Amount paid" value={amountPaid} onChange={e=>setAmountPaid(e.target.value)} />
        <button onClick={submit} className="bg-red-600 text-white px-4 py-2 rounded w-full mt-2">Complete Sale</button>
      </Card>
    </div>
  );
}
