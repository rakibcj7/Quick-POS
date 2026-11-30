'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';
import { toast } from '@/lib/toast';

export type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  balance_due: number;
};

type Props = {
  shopId: string;
  onSaved: (supplier: Supplier) => void;
  onCancel: () => void;
};

function sanitizeDecimal(s: string): string {
  const cleaned = s.replace(/[^0-9.]/g, '');
  const [first, ...rest] = cleaned.split('.');
  return rest.length ? `${first}.${rest.join('')}` : first;
}

export default function SupplierForm({ shopId, onSaved, onCancel }: Props) {
  const supabase = createClient();
  const { t } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [given, setGiven] = useState('');
  const [openingDue, setOpeningDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError(t('suppliers.requiredName')); return; }
    const givenVal = Number(given) || 0;
    const dueVal = Number(openingDue) || 0;
    if (givenVal < 0 || dueVal < 0) { setError(t('suppliers.negativeAmounts')); return; }
    setBusy(true);
    setError('');
    try {
      const supplierId = newId();
      const balance = Math.max(0, dueVal - givenVal);
      const supplier = {
        id: supplierId,
        shop_id: shopId,
        name: name.trim(),
        phone: phone.trim() || null,
        address: null,
        balance_due: balance,
      };
      const payment = givenVal > 0
        ? { id: newId(), shop_id: shopId, supplier_id: supplierId, amount: givenVal, remark: 'Opening payment' }
        : null;

      await persist('supplier.insert', { supplier, payment }, async () =>
        supabase.rpc('replay_supplier_insert', {
          p_op_id: supplierId,
          p_supplier: supplier,
          p_payment: payment,
        }),
      );

      onSaved({ id: supplierId, name: supplier.name, phone: supplier.phone, address: null, balance_due: balance });
      toast(t('suppliers.added'));
    } catch (err: any) {
      setError(err.message || t('suppliers.couldNotSave'));
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';
  const monoClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      {error && (
        <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">
          {error}
        </div>
      )}

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">{t('suppliers.name')}</span>
        <input type="text" required placeholder={t('suppliers.namePlaceholder')} value={name} onChange={e => setName(e.target.value)} className={inputClass} />
      </label>

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">{t('suppliers.phoneOptional')} <span className="text-on-surface-variant">({t('common.optional')})</span></span>
        <input type="tel" inputMode="numeric" placeholder={t('suppliers.phonePlaceholder')} value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">{t('suppliers.originallyDue')} (৳)</span>
          <input type="text" inputMode="decimal" placeholder="0" value={openingDue} onChange={e => setOpeningDue(sanitizeDecimal(e.target.value))} className={monoClass} />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">{t('suppliers.givenNow')} (৳)</span>
          <input type="text" inputMode="decimal" placeholder="0" value={given} onChange={e => setGiven(sanitizeDecimal(e.target.value))} className={monoClass} />
        </label>
      </div>
      <p className="font-body text-[0.72rem] text-on-surface-variant">
        {t('suppliers.remaining')}: ৳ {Math.max(0, (Number(openingDue) || 0) - (Number(given) || 0)).toLocaleString('en-IN')}
      </p>

      <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
        <button type="button" onClick={onCancel} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-gutter-xs py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50">
          <Check className="w-4 h-4" aria-hidden="true" /> {busy ? t('common.saving') : t('suppliers.save')}
        </button>
      </div>
    </form>
  );
}