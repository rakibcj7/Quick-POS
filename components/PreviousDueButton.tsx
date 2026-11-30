'use client';

import { useState } from 'react';
import { History, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default function PreviousDueButton({
  customerId,
  shopId,
  balanceDue,
  onAdded,
}: {
  customerId: string;
  shopId: string;
  balanceDue: number;
  onAdded?: (r: { amount: number; newBalance: number }) => void;
}) {
  const supabase = createClient();
  const { t } = useApp();
  const current = Number(balanceDue || 0);

  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openModal = () => {
    setAmount('');
    setRemark('');
    setError('');
    setOpen(true);
  };

  const add = async () => {
    if (busy) return;
    setBusy(true);
    const val = Number(amount);
    if (!val || val <= 0) { setBusy(false); setError(t('customers.previousDueRequired')); return; }
    const newBalance = current + val;
    onAdded?.({ amount: val, newBalance });
    setOpen(false);
    setAmount('');
    setRemark('');
    setBusy(false);
    try {
      await persist('customer.previous_due', { customerId, shopId, amount: val, remark: remark.trim() || null }, async () =>
        supabase.rpc('replay_customer_previous_due', {
          p_op_id: newId(),
          p_customer_id: customerId,
          p_shop_id: shopId,
          p_amount: val,
        }),
      );
    } catch {
      // silent: outbox will retry
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change"
      >
        <History className="w-4 h-4" aria-hidden="true" />
        {t('customers.previousDue')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="prevdue-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="prevdue-title" className="font-headline text-title-md text-on-surface">{t('customers.previousDueTitle')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('repay.close')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
                {error}
              </div>
            )}

            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">{t('customers.grandDue')}</span>
              <span className="font-headline text-title-md text-error tabular-nums">{money(current)}</span>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('customers.previousDueAmount')}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={amount}
                onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('repay.remark')} <span className="text-on-surface-variant">({t('common.optional')})</span></span>
              <input
                type="text"
                placeholder={t('repay.remarkPlaceholder')}
                value={remark}
                onChange={e => setRemark(e.target.value)}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={() => setOpen(false)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
              <button
                type="button"
                onClick={add}
                disabled={busy}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {busy ? t('common.saving') : t('customers.previousDueTitle')}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}