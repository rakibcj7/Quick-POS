'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Plus, Minus, Check } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number };
type Customer = { id: string; name: string; phone: string; balance_due: number };

type Props = {
  shopId: string;
  products: Product[];
  customers: Customer[];
};

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default function NewSaleCart({ shopId, products, customers }: Props) {
  const supabase = createClient();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState('0');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const categories = useMemo(() => {
    const set = new Set(products.map(p => p.category).filter(Boolean) as string[]);
    return ['All', ...Array.from(set).slice(0, 4)];
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(p => {
      if (category !== 'All' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return Number(p.stock_qty) > 0;
    });
  }, [products, query, category]);

  const add = (id: string) => setCart(c => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const dec = (id: string) =>
    setCart(c => {
      const next = { ...c };
      next[id] = Math.max(0, (next[id] || 0) - 1);
      if (next[id] === 0) delete next[id];
      return next;
    });

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const p = products.find(x => x.id === id);
          return p ? { product: p, qty } : null;
        })
        .filter(Boolean) as { product: Product; qty: number }[],
    [cart, products]
  );

  const subtotal = lines.reduce((s, l) => s + Number(l.product.sell_price || 0) * l.qty, 0);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const disc = Math.max(0, parseInt(discount || '0', 10) || 0);
  const total = Math.max(0, subtotal - disc);

  const complete = async () => {
    if (lines.length === 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      const customer = customers.find(c => c.id === customerId);
      const { data: sale, error: saleErr } = await supabase
        .from('sales')
        .insert({
          shop_id: shopId,
          customer_id: customer?.id || null,
          customer_name: customer?.name || 'Walk-in Customer',
          total_amount: total,
          item_count: itemCount,
          payment_status: 'paid',
        })
        .select('id')
        .single();
      if (saleErr) throw saleErr;

      await supabase.from('sale_items').insert(
        lines.map(l => ({
          sale_id: sale.id,
          product_id: l.product.id,
          name: l.product.name,
          quantity: l.qty,
          price: Number(l.product.sell_price || 0),
          line_total: Number(l.product.sell_price || 0) * l.qty,
        }))
      );

      await Promise.all(
        lines.map(l =>
          supabase
            .from('products')
            .update({ stock_qty: Math.max(0, Number(l.product.stock_qty || 0) - l.qty) })
            .eq('id', l.product.id)
        )
      );

      router.push(`/sales/${sale.id}`);
      router.refresh();
    } catch (e: any) {
      setError(e.message || 'Could not complete sale');
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      {/* Product picker */}
      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        <label className="relative flex items-center">
          <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search product..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
          />
        </label>

        <div className="flex items-center gap-gutter-sm overflow-x-auto">
          {categories.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-state-change ${
                category === c
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
            No products found.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-gutter-md items-stretch">
            {visible.map(p => {
              const low = Number(p.stock_qty) <= 5;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => add(p.id)}
                  className="text-left bg-surface border border-outline-variant hover:border-primary rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change h-full"
                >
                  <div className="flex items-center justify-between gap-gutter-xs w-full">
                    <span className={`font-label text-label-sm ${low ? 'text-error' : 'text-on-surface-variant'}`}>{p.stock_qty} left</span>
                    <span className={`w-2 h-2 rounded-full ${low ? 'bg-error' : 'bg-accent'}`} aria-hidden="true" />
                  </div>
                  <span className="font-title text-title-md text-on-surface block truncate">{p.name}</span>
                  <div className="flex items-center justify-between gap-gutter-xs w-full pt-gutter-xs">
                    <span className="font-label text-label-lg text-primary tabular-nums">{money(Number(p.sell_price || 0))}</span>
                    <span className="w-7 h-7 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Cart panel */}
      <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
          <h2 className="font-headline text-title-lg text-on-surface">Cart</h2>
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-sm tabular-nums">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        {error && (
          <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-gutter-md">
          {lines.length === 0 ? (
            <p className="text-center text-on-surface-variant py-6 font-body text-body-md">Your cart is empty. Tap a product to add it.</p>
          ) : (
            lines.map(l => (
              <div key={l.product.id} className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface truncate">{l.product.name}</span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{money(Number(l.product.sell_price || 0))}</span>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  <button type="button" onClick={() => dec(l.product.id)} aria-label="Decrease quantity" className="w-8 h-8 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums w-6 text-center">{l.qty}</span>
                  <button type="button" onClick={() => add(l.product.id)} aria-label="Increase quantity" className="w-8 h-8 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center hover:bg-surface-container">
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline-variant">
          <div className="flex items-center justify-between gap-gutter-sm">
            <label htmlFor="customer-select" className="font-body text-body-md text-on-surface-variant">Customer</label>
            <select
              id="customer-select"
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
              className="rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-xs text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            >
              <option value="">Walk-in</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <label htmlFor="discount-input" className="font-body text-body-md text-on-surface-variant">Discount (৳)</label>
            <input
              id="discount-input"
              type="number"
              min="0"
              value={discount}
              onChange={e => setDiscount(e.target.value)}
              className="w-24 text-right rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-xs font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <span className="font-headline text-title-md text-on-surface">Total</span>
            <span className="font-headline text-headline-md text-primary tabular-nums">{money(total)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={complete}
          disabled={lines.length === 0 || busy}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change disabled:opacity-50"
        >
          <Check className="w-5 h-5" aria-hidden="true" />
          <span className="font-label text-label-lg tabular-nums">
            {busy ? 'Saving…' : `Complete sale · ${money(total)}`}
          </span>
        </button>
      </section>
    </div>
  );
}