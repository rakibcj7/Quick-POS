'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Trash2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist } from '@/lib/outbox';
import { useCachedQuery } from '@/hooks/useCachedList';

type Product = { id: string; name: string; category: string; sell_price: number; cost_price: number; stock_qty: number; unit: string };
const CATEGORIES = ['Groceries', 'Beverages', 'Snacks', 'Personal care'];
const CUSTOM = '__custom__';

async function fetchProduct(id: string): Promise<Product | null> {
  const supabase = createClient();
  const { data } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
  return (data as Product | null) ?? null;
}

export default function ProductEditForm({ id }: { id: string }) {
  const supabase = createClient();
  const router = useRouter();
  const { data, loading, hydrated } = useCachedQuery<Product | null>(`product:${id}`, () => fetchProduct(id));

  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [customMode, setCustomMode] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [unit, setUnit] = useState<'pcs' | 'kg'>('pcs');
  const [stock, setStock] = useState('');
  const [lowStock, setLowStock] = useState('5');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [seeded, setSeeded] = useState(false);

  // Seed the form once the product (from cache or network) is available.
  if (data && !seeded) {
    setSeeded(true);
    setName(data.name || '');
    setCategory(data.category || CATEGORIES[0]);
    setCustomMode(Boolean(data.category) && !CATEGORIES.includes(data.category as string));
    setCustomCategory(data.category || '');
    setSellPrice(String(data.sell_price ?? ''));
    setCostPrice(String(data.cost_price ?? ''));
    setUnit(data.unit === 'kg' ? 'kg' : 'pcs');
    setStock(String(data.stock_qty ?? ''));
  }

  const productId = data?.id ?? id;

  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Product name is required.'); return; }
    const finalCategory = customMode ? customCategory.trim() : category;
    if (!finalCategory) { setError('Category is required.'); return; }
    setBusy(true);
    setError('');
    const changes = {
      name: name.trim(),
      category: finalCategory,
      sell_price: Number(sellPrice) || 0,
      cost_price: Number(costPrice) || 0,
      stock_qty: Number(stock) || 0,
      unit,
      updated_at: new Date().toISOString(),
    };
    try {
      await persist('product.update', { id: productId, changes }, () =>
        supabase.from('products').update(changes).eq('id', productId),
      );
      router.push('/products');
      router.refresh();
    } catch (e: any) {
      setError(e.message || 'Could not update product');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;
    setBusy(true);
    setError('');
    try {
      await persist('product.update', { id: productId, changes: { archived: true } }, () =>
        supabase.from('products').update({ archived: true }).eq('id', productId),
      );
      router.push('/products');
      router.refresh();
    } catch (e: any) {
      setError(e.message || 'Could not delete product');
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';
  const monoClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  if (!hydrated || loading || !data) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">Loading product…</div>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl">
        {error && (
          <div role="alert" className="mb-gutter-lg p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
            {error}
          </div>
        )}
        <form onSubmit={update} className="flex flex-col gap-gutter-lg">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Product name</span>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className={inputClass} />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Category</span>
            <select
              value={customMode ? CUSTOM : category}
              onChange={e => {
                if (e.target.value === CUSTOM) { setCustomMode(true); }
                else { setCustomMode(false); setCategory(e.target.value); }
              }}
              className={inputClass}
            >
              {CATEGORIES.map(c => (
                <option key={c}>{c}</option>
              ))}
              <option value={CUSTOM}>Custom…</option>
            </select>
          </label>

          {customMode && (
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Custom category name</span>
              <input
                type="text"
                placeholder="e.g. Electronics"
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
                className={inputClass}
              />
            </label>
          )}

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Selling unit</span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {([
              { value: 'pcs', label: 'Pieces (pcs)' },
              { value: 'kg', label: 'Weight (kg)' },
            ] as const).map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setUnit(opt.value)}
                className={`px-gutter-md py-gutter-md rounded-md border font-label text-label-md transition-colors duration-state-change ${
                  unit === opt.value
                    ? 'border-primary bg-primary-container text-on-primary-container'
                    : 'border-outline-variant bg-surface text-on-surface-variant hover:border-outline'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </label>

        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              Selling price{unit === 'kg' ? ' per kg' : ''} (৳)
            </span>
            <input type="number" inputMode="decimal" step="0.01" required value={sellPrice} onChange={e => setSellPrice(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Cost price (৳)</span>
            <input type="number" inputMode="decimal" step="0.01" value={costPrice} onChange={e => setCostPrice(e.target.value)} className={monoClass} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              Stock qty{unit === 'kg' ? ' (kg)' : ''}
            </span>
            <input type="number" inputMode={unit === 'kg' ? 'decimal' : 'numeric'} step={unit === 'kg' ? '0.01' : '1'} required value={stock} onChange={e => setStock(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              Low-stock alert{unit === 'kg' ? ' (kg)' : ''}
            </span>
            <input type="number" inputMode={unit === 'kg' ? 'decimal' : 'numeric'} step={unit === 'kg' ? '0.01' : '1'} value={lowStock} onChange={e => setLowStock(e.target.value)} className={monoClass} />
          </label>
        </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change mt-gutter-xs disabled:opacity-50"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">{busy ? 'Saving…' : 'Update product'}</span>
          </button>
        </form>
      </section>

      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-surface text-error border border-outline-variant hover:bg-error-container font-label text-label-lg transition-colors duration-state-change disabled:opacity-50"
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        <span>Delete product</span>
      </button>
    </div>
  );
}