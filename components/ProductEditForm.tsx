'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Trash2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist } from '@/lib/outbox';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useApp } from '@/components/AppProviders';
import { readCache, writeCache } from '@/lib/clientCache';
import { toast } from '@/lib/toast';

type Product = { id: string; shop_id: string; name: string; category: string; sell_price: number; cost_price: number; stock_qty: number; low_stock: number; unit: string; archived?: boolean };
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
  const { t, tc } = useApp();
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
    setLowStock(String(data.low_stock ?? 5));
  }

  const productId = data?.id ?? id;

  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError(t('products.requiredName')); return; }
    const finalCategory = customMode ? customCategory.trim() : category;
    if (!finalCategory) { setError(t('products.requiredCategory')); return; }
    setBusy(true);
    setError('');
    const changes = {
      name: name.trim(),
      category: finalCategory,
      sell_price: Number(sellPrice) || 0,
      cost_price: Number(costPrice) || 0,
      stock_qty: Number(stock) || 0,
      low_stock: Number(lowStock) || 0,
      unit,
      updated_at: new Date().toISOString(),
    };
    try {
      await persist('product.update', { id: productId, changes }, () =>
        supabase.from('products').update(changes).eq('id', productId),
      );
      // Reflect the change immediately in the offline cache so the list and
      // edit form don't keep showing stale values after navigating back.
      try {
        const shopId = data?.shop_id;
        writeCache(`product:${productId}`, { ...data, ...changes } as Product);
        if (shopId) {
          const listKey = `products:${shopId}`;
          const cached = readCache<Product[]>(listKey);
          if (cached) {
            writeCache(listKey, cached.map(p => (p.id === productId ? { ...p, ...changes } : p)));
          }
        }
      } catch {
        // cache patch is best-effort
      }
      toast(t('products.updated'));
      router.push('/products');
      router.refresh();
    } catch (e: any) {
      setError(e.message || t('products.couldNotUpdate'));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(t('products.confirmDeleteDesc'))) return;
    setBusy(true);
    setError('');
    try {
      await persist('product.update', { id: productId, changes: { archived: true } }, () =>
        supabase.from('products').update({ archived: true }).eq('id', productId),
      );
      // Drop the product from the offline caches so it disappears from the list.
      try {
        const shopId = data?.shop_id;
        writeCache(`product:${productId}`, { ...data, archived: true } as Product);
        if (shopId) {
          const listKey = `products:${shopId}`;
          const cached = readCache<Product[]>(listKey);
          if (cached) {
            writeCache(listKey, cached.filter(p => p.id !== productId));
          }
        }
      } catch {
        // cache patch is best-effort
      }
      toast(t('products.deleted'));
      router.push('/products');
      router.refresh();
    } catch (e: any) {
      setError(e.message || t('products.couldNotDelete'));
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';
  const monoClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  if (!hydrated || loading || !data) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('products.loading')}</div>;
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
            <span className="font-label text-label-md text-on-surface">{t('products.name')}</span>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className={inputClass} />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">{t('products.category')}</span>
            <select
              value={customMode ? CUSTOM : category}
              onChange={e => {
                if (e.target.value === CUSTOM) { setCustomMode(true); }
                else { setCustomMode(false); setCategory(e.target.value); }
              }}
              className={inputClass}
            >
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{tc(c)}</option>
              ))}
              <option value={CUSTOM}>{t('common.custom')}</option>
            </select>
          </label>

          {customMode && (
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('products.customCategory')}</span>
              <input
                type="text"
                placeholder={t('products.customCategoryPlaceholder')}
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
                className={inputClass}
              />
            </label>
          )}

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">{t('products.sellingUnit')}</span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {([
              { value: 'pcs', label: t('products.pieces') },
              { value: 'kg', label: t('products.weight') },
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
              {t('products.sellingPrice')}{unit === 'kg' ? ` ${t('products.perKg')}` : ''} (৳)
            </span>
            <input type="number" inputMode="decimal" step="0.01" required value={sellPrice} onChange={e => setSellPrice(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">{t('products.costPrice')} (৳)</span>
            <input type="number" inputMode="decimal" step="0.01" value={costPrice} onChange={e => setCostPrice(e.target.value)} className={monoClass} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              {t('products.stockQty')}{unit === 'kg' ? ` ${t('products.perKg')}` : ''}
            </span>
            <input type="number" inputMode={unit === 'kg' ? 'decimal' : 'numeric'} step={unit === 'kg' ? '0.01' : '1'} required value={stock} onChange={e => setStock(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              {t('products.lowStockAlert')}{unit === 'kg' ? ` ${t('products.perKg')}` : ''}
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
            <span className="font-label text-label-lg">{busy ? t('common.saving') : t('products.update')}</span>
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
        <span>{t('products.delete')}</span>
      </button>
    </div>
  );
}