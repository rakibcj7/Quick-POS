'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Plus, X, Check, Camera } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

type Customer = { id: string; name: string; phone: string; balance_due: number; preferred_app: string | null; photo_url: string | null };

const APPS = ['WhatsApp', 'SMS', 'Messenger', 'Telegram'];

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

export default function CustomersView({ shopId, customers }: { shopId: string; customers: Customer[] }) {
  const supabase = createClient();
  const [list, setList] = useState<Customer[]>(customers);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [app, setApp] = useState('WhatsApp');
  const [photo, setPhoto] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(c => `${c.name} ${c.phone}`.toLowerCase().includes(q));
  }, [list, query]);

  const openAdd = () => { setShowAdd(true); setError(''); };
  const closeAdd = () => { setShowAdd(false); setError(''); };

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { data, error } = await supabase
        .from('customers')
        .insert({ shop_id: shopId, name: name.trim(), phone: phone.trim(), balance_due: 0, preferred_app: app, photo_url: photo || null })
        .select('id, name, phone, balance_due, preferred_app, photo_url')
        .single();
      if (error) throw error;
      setList(prev => [data as Customer, ...prev]);
      setName('');
      setPhone('');
      setApp('WhatsApp');
      setPhoto('');
      setShowAdd(false);
    } catch (e: any) {
      setError(e.message || 'Could not save customer');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change';

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Search + Add */}
      <div className="flex items-center gap-gutter-sm">
        <label className="relative flex items-center flex-1">
          <Search className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search name or phone..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
          />
        </label>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg shrink-0 transition-colors duration-state-change"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add customer</span>
        </button>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          No customers found.
        </div>
      ) : (
        <section className="flex flex-col gap-gutter-sm" aria-label="Saved customers">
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
                      {[c.phone || 'No phone', c.preferred_app].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                  <span className={`font-title text-title-md tabular-nums ${due ? 'text-error' : 'text-on-surface'}`}>{money(Number(c.balance_due || 0))}</span>
                  <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${due ? 'bg-warning-container text-on-warning-container' : 'bg-accent-container text-on-accent-container'}`}>
                    {due ? 'Due' : 'Settled'}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="add-cust-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
              <h2 id="add-cust-title" className="font-headline text-title-md text-on-surface">New customer</h2>
              <button type="button" onClick={closeAdd} aria-label="Close popup" className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">{error}</div>
            )}

            <form onSubmit={save} className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <label className="relative w-14 h-14 rounded-full bg-surface-container border border-outline-variant flex flex-col items-center justify-center cursor-pointer hover:border-primary shrink-0 overflow-hidden">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-on-surface-variant" aria-hidden="true" />
                      <span className="font-label text-label-sm text-on-surface">Photo</span>
                    </>
                  )}
                  <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" aria-label="Optional profile picture" />
                </label>
                <label className="flex flex-col gap-gutter-xs flex-1">
                  <span className="font-label text-label-md text-on-surface">Customer name</span>
                  <input
                    type="text"
                    placeholder="e.g. Arifur Rahman"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full rounded-md border border-outline-variant bg-surface-container-low focus:bg-surface px-gutter-md py-gutter-sm text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Phone number</span>
                <input type="tel" inputMode="numeric" placeholder="017XX-XXXXXX" required value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} />
              </label>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Send receipts via</span>
                <div className="grid grid-cols-4 gap-gutter-xs" role="radiogroup" aria-label="Preferred messaging app">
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

              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                <button type="button" onClick={closeAdd} className="inline-flex items-center justify-center px-gutter-md py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface hover:border-outline font-label text-label-lg transition-colors duration-state-change">
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change disabled:opacity-50">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{busy ? 'Saving…' : 'Save'}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}