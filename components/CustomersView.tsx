'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Plus, X } from 'lucide-react';
import CustomerForm, { type Customer } from '@/components/CustomerForm';
import { createClient } from '@/utils/supabase/client';
import { useCachedList } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { useApp } from '@/components/AppProviders';

async function fetchCustomers(shopId: string): Promise<Customer[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('shop_id', shopId)
    .order('name');
  if (error) throw error;
  return (data as Customer[] | null) ?? [];
}

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}
function initials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function Avatar({ name, photo, due }: { name: string; photo?: string | null; due: boolean }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={name} className="w-10 h-10 rounded-full object-cover shrink-0" />;
  }
  return (
    <span className={`w-10 h-10 rounded-full flex items-center justify-center font-headline text-label-lg shrink-0 ${due ? 'bg-warning-container text-on-warning-container' : 'bg-accent-container text-on-accent-container'}`}>
      {initials(name || '?')}
    </span>
  );
}

export default function CustomersView() {
  const { t } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const router = useRouter();
  const { data: list, setData: setList } = useCachedList<Customer[]>(
    `customers:${shopId}`,
    [],
    () => fetchCustomers(shopId),
  );
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(c => `${c.name} ${c.phone}`.toLowerCase().includes(q));
  }, [list, query]);

  const onAdd = () => {
    // Desktop: dedicated page with breadcrumb. Mobile: modal.
    if (window.matchMedia('(min-width: 768px)').matches) {
      router.push('/customers/new');
    } else {
      setShowAdd(true);
    }
  };

  const onSaved = (c: Customer) => {
    setList(prev => [c, ...prev]);
    setShowAdd(false);
  };

  useEffect(() => {
    const onRepaid = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail?.customerId) return;
      setList(prev => prev.map(c => c.id === detail.customerId
        ? { ...c, balance_due: detail.newBalance }
        : c));
    };
    window.addEventListener('qpos:customer-repaid', onRepaid);
    return () => window.removeEventListener('qpos:customer-repaid', onRepaid);
  }, [setList]);

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('customers.loading')}</div>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Search + Add */}
      <div className="flex items-center gap-gutter-sm">
        <label className="relative flex items-center flex-1">
          <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder={t('customers.search')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
          />
        </label>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg shrink-0 transition-colors duration-state-change"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('customers.add')}</span>
        </button>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          {t('customers.noFound')}
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-sm" aria-label={t('customers.saved')}>
          {visible.map(c => {
            const due = Number(c.balance_due) > 0;
            return (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <Avatar name={c.name} photo={c.photo_url} due={due} />
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-title text-title-md text-on-surface truncate">{c.name}</span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                      {[c.phone || t('customers.noPhone'), c.preferred_app].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                  <span className={`font-headline text-headline-lg tabular-nums ${due ? 'text-error' : 'text-on-surface-variant'}`}>{money(Number(c.balance_due || 0))}</span>
                  <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${due ? 'bg-warning-container text-on-warning-container' : 'bg-accent-container text-on-accent-container'}`}>
                    {due ? t('common.due') : t('common.settled')}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* Mobile add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="add-cust-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="add-cust-title" className="font-headline text-title-md text-on-surface">{t('customers.new')}</h2>
              <button type="button" onClick={() => setShowAdd(false)} aria-label={t('settings.closePopup')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <CustomerForm shopId={shopId} onSaved={onSaved} onCancel={() => setShowAdd(false)} />
          </section>
        </div>
      )}
    </div>
  );
}