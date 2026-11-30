'use client';

import { useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default function RepayButton({
  customerId,
  shopId,
  balanceDue,
  onRepaid,
}: {
  customerId: string;
  shopId: string;
  balanceDue: number;
  onRepaid?: (r: { id: string; amount: number; remark: string | null; method: string; newBalance: number }) => void;
}) {
  const supabase = createClient();
  const { t } = useApp();
  const max = Number(balanceDue || 0);

  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [remark, setRemark] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openModal = () => {
    setAmount('');
    setRemark('');
    setError('');
    setOpen(true);
  };

  const repay = async () => {
    if (busy) return;
    setBusy(true);
    const val = Number(amount);
    if (!val || val <= 0) { setBusy(false); setError(t('repay.amountRequired')); return; }
    if (val > max) { setBusy(false); setError(`${t('repay.amountExceed')} ${money(max)}.`); return; }
    const newBalance = Math.max(0, max - val);
    const repayment = {
      id: newId(),
      shop_id: shopId,
      customer_id: customerId,
      amount: val,
      method: paymentMethod,
      remark: remark.trim() || null,
    };
    // Optimistic: update the UI immediately, regardless of server response.
    onRepaid?.({ id: repayment.id, amount: val, remark: repayment.remark, method: paymentMethod, newBalance });
    setOpen(false);
    setAmount('');
    setRemark('');
    setBusy(false);
    // Persist silently in the background.
    try {
      await persist('repayment', { repayment, balanceDelta: val, amount: val, customerId }, async () =>
        supabase.rpc('replay_repayment', {
          p_op_id: repayment.id,
          p_repayment: repayment,
          p_customer_id: customerId,
          p_balance_delta: -val,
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
        disabled={max <= 0}
        className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change disabled:opacity-50"
      >
        <Wallet className="w-4 h-4" aria-hidden="true" />
        {t('repay.button')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="repay-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="repay-title" className="font-headline text-title-md text-on-surface">{t('repay.title')}</h2>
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
              <span className="font-label text-label-md text-on-surface-variant">{t('repay.grandDue')}</span>
              <span className="font-headline text-title-md text-error tabular-nums">{money(max)}</span>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('repay.amountToPay')}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder={String(max)}
                value={amount}
                onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setAmount(String(max))}
                className="px-gutter-md py-gutter-xs rounded-md border border-accent bg-accent-container text-on-accent-container font-label text-label-md hover:bg-accent hover:text-on-accent transition-colors duration-state-change"
              >
                {t('repay.payFull')} {money(max)}
              </button>
            </div>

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

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Payment method</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs" role="radiogroup" aria-label={t('common.paymentMethod')}>
                {[
                  { value: 'cash', label: t('common.cash') },
                  { value: 'bkash', label: t('common.bkash') },
                  { value: 'nagad', label: t('common.nagad') },
                  { value: 'rocket', label: t('common.rocket') },
                ].map(method => (
                  <button
                    key={method.value}
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === method.value}
                    onClick={() => setPaymentMethod(method.value)}
                    className={`h-11 rounded-lg border-2 font-label text-label-md font-bold transition-colors ${
                      paymentMethod === method.value
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-outline-variant bg-surface text-on-surface hover:border-primary'
                    }`}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={() => setOpen(false)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
              <button
                type="button"
                onClick={repay}
                disabled={busy || max <= 0}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {busy ? t('common.saving') : t('repay.title')}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}