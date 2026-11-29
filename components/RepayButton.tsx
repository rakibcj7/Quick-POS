'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist } from '@/lib/outbox';

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

export default function RepayButton({ customerId, shopId, balanceDue }: { customerId: string; shopId: string; balanceDue: number }) {
  const router = useRouter();
  const supabase = createClient();
  const max = Number(balanceDue || 0);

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

  const repay = async () => {
    const val = Number(amount);
    if (!val || val <= 0) { setError('Enter an amount greater than 0.'); return; }
    if (val > max) { setError(`Amount cannot exceed ${money(max)}.`); return; }
    setBusy(true);
    setError('');
    try {
      const newBalance = Math.max(0, max - val);
      const repayment = {
        shop_id: shopId,
        customer_id: customerId,
        amount: val,
        remark: remark.trim() || null,
      };
      await persist('repayment', { repayment, newBalance, customerId }, async () => {
        const ins = await supabase.from('repayments').insert(repayment);
        if (ins.error) return { error: ins.error };
        const up = await supabase
          .from('customers')
          .update({ balance_due: newBalance, updated_at: new Date().toISOString() })
          .eq('id', customerId);
        return { error: up.error };
      });
      setOpen(false);
      setAmount('');
      setRemark('');
      router.refresh();
    } catch (e: any) {
      setError(e.message || 'Could not record payment');
      setBusy(false);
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
        Payment
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="repay-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="repay-title" className="font-headline text-title-md text-on-surface">Record payment</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
                {error}
              </div>
            )}

            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">Grand due</span>
              <span className="font-headline text-title-md text-error tabular-nums">{money(max)}</span>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Amount to pay (৳)</span>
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
                Pay full {money(max)}
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Remark <span className="text-on-surface-variant">(optional)</span></span>
              <input
                type="text"
                placeholder="e.g. Cash, part payment"
                value={remark}
                onChange={e => setRemark(e.target.value)}
                className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button type="button" onClick={() => setOpen(false)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">Cancel</button>
              <button
                type="button"
                onClick={repay}
                disabled={busy || max <= 0}
                className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Record payment'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}