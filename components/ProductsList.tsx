'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Plus, Package, AlertTriangle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedList } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';

type Product = { id: string; name: string; category: string; stock_qty: number; low_stock: number; unit: string; sell_price: number };

async function fetchProducts(shopId: string): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('shop_id', shopId)
    .eq('archived', false)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Product[] | null) ?? [];
}

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default function ProductsList({ initialFilter = 'All' }: { initialFilter?: string }) {
  const { t } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const { data: list } = useCachedList<Product[]>(
    `products:${shopId}`,
    [],
    () => fetchProducts(shopId),
  );
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(initialFilter);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    list.forEach(p => {
      const c = p.category || 'General';
      counts.set(c, (counts.get(c) || 0) + 1);
    });
    return Array.from(counts.entries());
  }, [list]);

  const lowStockCount = list.filter(p => Number(p.stock_qty) <= Number(p.low_stock ?? 5)).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter(p => {
      if (filter === 'Low stock' && Number(p.stock_qty) > Number(p.low_stock ?? 5)) return false;
      if (filter !== 'All' && filter !== 'Low stock' && (p.category || 'General') !== filter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [list, query, filter]);

  const chips = [
    { label: `${t('common.all')} (${list.length})`, value: 'All' },
    ...categories.map(([c, n]) => ({ label: `${c === 'General' ? t('common.general') : t(`category.${c}`)} (${n})`, value: c })),
    { label: `${t('products.lowStock')} (${lowStockCount})`, value: 'Low stock' },
  ];

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('products.loading')}</div>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Search + Add */}
      <div className="flex items-center gap-gutter-sm">
        <label className="relative flex items-center flex-1">
          <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder={t('products.search')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
          />
        </label>
        <Link
          href="/products/new"
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg shrink-0 transition-colors duration-state-change"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('common.add')}</span>
        </Link>
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-gutter-sm overflow-x-auto">
        {chips.map(c => (
          <button
            key={c.value}
            type="button"
            onClick={() => setFilter(c.value)}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-state-change ${
              filter === c.value
                ? 'bg-accent text-on-accent'
                : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Product list */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <Package size={44} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">{t('products.noFound')}</p>
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-sm" aria-label={t('products.inventory')}>
          {visible.map(p => {
            const low = Number(p.stock_qty) <= Number(p.low_stock ?? 5);
            const sku = `SKU-${p.id.slice(0, 4).toUpperCase()}`;
            return (
              <Link
                key={p.id}
                href={`/products/${p.id}/edit`}
                className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${low ? 'bg-error-container text-on-error-container' : 'bg-accent-container text-on-accent-container'}`}>
                    {low ? <AlertTriangle className="w-4 h-4" aria-hidden="true" /> : <Package className="w-4 h-4" aria-hidden="true" />}
                  </span>
<div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate">{p.name}</span>
                      <span className="font-body text-body-sm text-on-surface-variant truncate">
                        {p.category ? t(`category.${p.category}`) : t('common.general')} · {sku}
                      </span>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                  <span className="font-title text-title-md text-on-surface tabular-nums">{money(Number(p.sell_price || 0))}{p.unit === 'kg' ? '/kg' : ''}</span>
                  <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${low ? 'bg-error-container text-on-error-container' : 'bg-accent-container text-on-accent-container'}`}>
                    {p.unit === 'kg' ? `${p.stock_qty} kg` : low ? `${p.stock_qty} left` : `${p.stock_qty} in stock`}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}