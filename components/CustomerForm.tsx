'use client';

import { useState } from 'react';
import { Check, Camera, History } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { persist, newId } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';
import { toast } from '@/lib/toast';

export type Customer = { id: string; name: string; phone: string; balance_due: number; previous_due?: number; preferred_app: string | null; photo_url: string | null };

const APPS = ['WhatsApp', 'SMS', 'Messenger', 'Telegram'];

type Props = {
  shopId: string;
  onSaved: (customer: Customer) => void;
  onCancel: () => void;
};

export default function CustomerForm({ shopId, onSaved, onCancel }: Props) {
  const supabase = createClient();
  const { t } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [app, setApp] = useState('WhatsApp');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPrevDue, setShowPrevDue] = useState(false);
  const [prevDue, setPrevDue] = useState('');

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    const customer: Customer = {
      id: newId(),
      name: name.trim(),
      phone: phone.trim(),
      balance_due: Number(prevDue) || 0,
      previous_due: Number(prevDue) || 0,
      preferred_app: app,
      photo_url: photo || null,
    };
    try {
      await persist('customer.insert', { customer: { ...customer, shop_id: shopId } }, () =>
        supabase
          .from('customers')
          .upsert({ ...customer, shop_id: shopId }, { onConflict: 'id' })
          .select('id, name, phone, balance_due, previous_due, preferred_app, photo_url')
          .single(),
      );
      onSaved(customer);
      toast(t('customers.added'));
    } catch (e: any) {
      setError(e.message || t('customers.couldNotSave'));
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  return (
    <form onSubmit={save} className="flex flex-col gap-gutter-md">
      {error && (
        <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">{error}</div>
      )}

      <div className="flex items-center gap-gutter-md">
        <label className="relative w-14 h-14 rounded-full bg-surface-container border border-outline-variant flex flex-col items-center justify-center cursor-pointer hover:border-primary shrink-0 overflow-hidden">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={t('customers.preview')} className="w-full h-full object-cover" />
          ) : (
            <>
              <Camera className="w-5 h-5 text-on-surface-variant" aria-hidden="true" />
              <span className="font-label text-label-sm text-on-surface">{t('customers.photoLabel')}</span>
            </>
          )}
          <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" aria-label={t('customers.optionalPhoto')} />
        </label>
        <label className="flex flex-col gap-gutter-xs flex-1">
          <span className="font-label text-label-md text-on-surface">{t('customers.name')}</span>
          <input
            type="text"
            placeholder={t('customers.namePlaceholder')}
            required
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface-container-low focus:bg-surface px-gutter-md py-gutter-sm text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </label>
      </div>

      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">{t('customers.phone')}</span>
        <input type="tel" inputMode="numeric" placeholder={t('customers.phonePlaceholder')} value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} />
        <span className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
          {t('customers.phoneOptionalHint')}
        </span>
      </label>

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">{t('customers.receiptsVia')}</span>
        <div className="grid grid-cols-4 gap-gutter-xs" role="radiogroup" aria-label={t('customers.preferredApp')}>
          {APPS.map(a => (
            <button
              key={a}
              type="button"
              onClick={() => setApp(a)}
              className={`py-gutter-sm px-gutter-xs rounded-md font-label text-label-sm text-center transition-colors duration-state-change ${
                app === a ? 'bg-accent text-on-accent' : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => setShowPrevDue(v => !v)}
          aria-expanded={showPrevDue}
          className="inline-flex items-center justify-center gap-gutter-xs w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change"
        >
          <History className="w-4 h-4" aria-hidden="true" />
          {t('customers.previousDue')}
        </button>
        {showPrevDue && (
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">{t('customers.previousDueAmount')}</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={prevDue}
              onChange={e => setPrevDue(e.target.value.replace(/[^0-9]/g, ''))}
              className={inputClass}
            />
            <span className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
              {t('customers.previousDueHint')}
            </span>
          </label>
        )}
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
        <button type="button" onClick={onCancel} className="inline-flex items-center justify-center px-gutter-md py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-outline font-label text-label-lg transition-colors duration-state-change">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change disabled:opacity-50">
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{busy ? t('common.saving') : t('customers.save')}</span>
        </button>
      </div>
      <p className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
        {t('customers.receiptsHint')}
      </p>
    </form>
  );
}