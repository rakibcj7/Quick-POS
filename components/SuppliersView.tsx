'use client';

import { useMemo, useState } from 'react';
import { Search, Plus, X, Truck, Wallet } from 'lucide-react';
import SupplierForm, { type Supplier } from '@/components/SupplierForm';
import { createClient } from '@/utils/supabase/client';
import { useCachedList } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { persist, newId } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';

async function fetchSuppliers(shopId: string): Promise<Supplier[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .eq('shop_id', shopId)
    .order('name');
  if (error) throw error;
  return (data as Supplier[] | null) ?? [];
}

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}
function initials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
function sanitizeDecimal(s: string): string {
  const cleaned = s.replace(/[^0-9.]/g, '');
  const [first, ...rest] = cleaned.split('.');
  return rest.length ? `${first}.${rest.join('')}` : first;
}

export default function SuppliersView() {
  const { t } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const { data: list, setData: setList } = useCachedList<Supplier[]>(
    `suppliers:${shopId}`,
    [],
    () => fetchSuppliers(shopId),
  );
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [payFor, setPayFor] = useState<Supplier | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payRemark, setPayRemark] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(s => `${s.name} ${s.phone || ''}`.toLowerCase().includes(q));
  }, [list, query]);

  const totalDue = useMemo(() => list.reduce((s, x) => s + Number(x.balance_due || 0), 0), [list]);

  const onSaved = (s: Supplier) => {
    setList(prev => [s, ...prev]);
    setShowAdd(false);
  };

  const openPay = (s: Supplier) => {
    setPayFor(s);
    setPayAmount('');
    setPayRemark('');
    setPayError('');
  };

  const submitPay = async () => {
    if (!payFor) return;
    const val = Number(payAmount);
    if (!val || val <= 0) { setPayError(t('suppliers.amountRequired')); return; }
    if (val > Number(payFor.balance_due || 0)) { setPayError(`${t('suppliers.amountExceed')} ${money(Number(payFor.balance_due || 0))}.`); return; }
    setPayBusy(true);
    setPayError('');
    try {
      const supabase = createClient();
      const newBalance = Math.max(0, Number(payFor.balance_due || 0) - val);
      const payment = { id: newId(), shop_id: shopId, supplier_id: payFor.id, amount: val, remark: payRemark.trim() || null };
      await persist('supplier.payment', { payment, balanceDelta: val, amount: val, supplierId: payFor.id }, async () =>
        supabase.rpc('replay_supplier_payment', {
          p_op_id: payment.id,
          p_payment: payment,
          p_supplier_id: payFor.id,
          p_balance_delta: -val,
        }),
      );
      setList(prev => prev.map(x => x.id === payFor.id ? { ...x, balance_due: newBalance } : x));
      setPayFor(null);
    } catch (e: any) {
      setPayError(e.message || t('suppliers.couldNotRecord'));
      setPayBusy(false);
    }
  };

  if (shopLoading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">{t('suppliers.loading')}</div>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Summary */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">{t('suppliers.totalOutstanding')}</span>
          <span className={`font-headline text-headline-lg tabular-nums ${totalDue > 0 ? 'text-error' : 'text-accent'}`}>{money(totalDue)}</span>
        </div>
        <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
          <Truck className="w-5 h-5" aria-hidden="true" />
        </span>
      </section>

      {/* Search + Add */}
      <div className="flex items-center gap-gutter-sm">
        <label className="relative flex items-center flex-1">
          <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder={t('suppliers.search')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
          />
        </label>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg shrink-0 transition-colors duration-state-change"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('suppliers.add')}</span>
        </button>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          {t('suppliers.noFound')}
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-sm" aria-label={t('nav.suppliers')}>
          {visible.map(s => {
            const due = Number(s.balance_due) > 0;
            return (
              <article key={s.id} className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg">
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center font-headline text-label-lg shrink-0 ${due ? 'bg-warning-container text-on-warning-container' : 'bg-accent-container text-on-accent-container'}`}>
                    {initials(s.name || '?')}
                  </span>
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-title text-title-md text-on-surface truncate">{s.name}</span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">{s.phone || t('suppliers.noPhone')}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                  <span className={`font-headline text-title-lg tabular-nums ${due ? 'text-error' : 'text-on-surface-variant'}`}>{money(Number(s.balance_due || 0))}</span>
                  {due ? (
                    <button
                      type="button"
                      onClick={() => openPay(s)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-accent-container text-on-accent-container font-label text-label-sm hover:bg-accent hover:text-on-accent transition-colors duration-state-change"
                    >
                      <Wallet className="w-3.5 h-3.5" aria-hidden="true" /> {t('suppliers.give')}
                    </button>
                  ) : (
                    <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">{t('suppliers.settled')}</span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="add-sup-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="add-sup-title" className="font-headline text-title-md text-on-surface">{t('suppliers.new')}</h2>
              <button type="button" onClick={() => setShowAdd(false)} aria-label={t('suppliers.closePopup')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <SupplierForm shopId={shopId} onSaved={onSaved} onCancel={() => setShowAdd(false)} />
          </section>
        </div>
      )}

      {/* Payment modal */}
      {payFor && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="pay-sup-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="pay-sup-title" className="font-headline text-title-md text-on-surface">{t('suppliers.payTitled')} {payFor.name}</h2>
              <button type="button" onClick={() => setPayFor(null)} aria-label={t('suppliers.closePopup')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {payError && (
              <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">{payError}</div>
            )}

            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">{t('suppliers.outstanding')}</span>
              <span className="font-headline text-title-md text-error tabular-nums">{money(Number(payFor.balance_due || 0))}</span>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('suppliers.amountToGive')} (৳)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder={String(payFor.balance_due)}
                value={payAmount}
                onChange={e => setPayAmount(sanitizeDecimal(e.target.value))}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPayAmount(String(payFor.balance_due))}
                className="px-gutter-md py-gutter-xs rounded-md border border-accent bg-accent-container text-on-accent-container font-label text-label-md hover:bg-accent hover:text-on-accent transition-colors duration-state-change"
              >
                {t('suppliers.payFull')} {money(Number(payFor.balance_due || 0))}
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('repay.remark')} <span className="text-on-surface-variant">({t('common.optional')})</span></span>
              <input
                type="text"
                placeholder={t('repay.remarkPlaceholder')}
                value={payRemark}
                onChange={e => setPayRemark(e.target.value)}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={() => setPayFor(null)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
              <button
                type="button"
                onClick={submitPay}
                disabled={payBusy}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {payBusy ? t('common.saving') : t('suppliers.recordPayment')}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}