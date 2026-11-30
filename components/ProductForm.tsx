'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';
import { toast } from '@/lib/toast';

const CATEGORIES = ['Groceries', 'Beverages', 'Snacks', 'Personal care'];
const CUSTOM = '__custom__';

export default function ProductForm({ fromSale = false }: { fromSale?: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const { shop, loading: shopLoading } = useShop();
  const { t, tc } = useApp();
  const shopId = shop?.id ?? '';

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError(t('products.requiredName')); return; }
    const finalCategory = customMode ? customCategory.trim() : category;
    if (!finalCategory) { setError(t('products.requiredCategory')); return; }
    setBusy(true);
    setError('');
    const product = {
      id: newId(),
      shop_id: shopId,
      name: name.trim(),
      category: finalCategory,
      sell_price: Number(sellPrice) || 0,
      cost_price: Number(costPrice) || 0,
      stock_qty: Number(stock) || 0,
      unit,
    };
    try {
      await persist('product.insert', { product }, () => supabase.from('products').upsert(product, { onConflict: 'id' }));
      toast(t('products.added'));
      router.push(fromSale ? '/sales/new' : '/products');
      router.refresh();
    } catch (e: any) {
      setError(e.message || t('products.couldNotUpdate'));
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';
  const monoClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('common.loading')}</div>;
  }

  return (
    <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl">
      {error && (
        <div role="alert" className="mb-gutter-lg p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
          {error}
        </div>
      )}
      <form onSubmit={submit} className="flex flex-col gap-gutter-lg">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">{t('products.name')}</span>
          <input type="text" placeholder={t('products.namePlaceholder')} required value={name} onChange={e => setName(e.target.value)} className={inputClass} />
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
            <input type="number" inputMode="decimal" step="0.01" placeholder="0" required value={sellPrice} onChange={e => setSellPrice(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">{t('products.costPrice')} (৳)</span>
            <input type="number" inputMode="decimal" step="0.01" placeholder="0" value={costPrice} onChange={e => setCostPrice(e.target.value)} className={monoClass} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              {t('products.stockQty')}{unit === 'kg' ? ' (kg)' : ''}
            </span>
            <input type="number" inputMode={unit === 'kg' ? 'decimal' : 'numeric'} step={unit === 'kg' ? '0.01' : '1'} placeholder="0" required value={stock} onChange={e => setStock(e.target.value)} className={monoClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              {t('products.lowStockAlert')}{unit === 'kg' ? ' (kg)' : ''}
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
          <span className="font-label text-label-lg">{busy ? t('common.saving') : t('products.save')}</span>
        </button>
      </form>
    </section>
  );
}