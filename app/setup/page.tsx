'use client';

import { createClient } from '@/utils/supabase/client';
import { persist } from '@/lib/outbox';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import { useApp } from '@/components/AppProviders';

export default function SetupPage() {
  const supabase = createClient();
  const router = useRouter();
  const { t } = useApp();
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/login'); return; }
      const user = session.user;
      const metaName = user.user_metadata?.name;
      if (metaName && active) setOwnerName(metaName);

      const { data: shop } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (shop && active) router.push('/dashboard');
    };
    load();
    return () => { active = false; };
  }, [supabase, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Shop name is required.'); return; }
    if (!navigator.onLine) { setError('Reconnect to the internet before setting up your shop.'); return; }
    setBusy(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) { router.push('/login'); return; }

      const shop = {
        owner_id: userId,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      };

      const result = await persist('shop.insert', { shop, ownerName: ownerName.trim() }, () =>
        supabase.from('shops').insert(shop),
      );

      if (result.queued) {
        setError('Shop setup saved on this device. Reconnect to finish cloud setup.');
        setBusy(false);
        return;
      }

      if (ownerName.trim()) {
        await supabase.auth.updateUser({ data: { name: ownerName.trim() } });
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthGuard>
      <main className="min-h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center px-gutter-lg py-section sm:py-gutter-xl bg-background text-on-surface font-body antialiased">
        <div className="flex flex-col gap-gutter-xl">
          {/* Step Header */}
          <header className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-accent text-on-accent font-label text-label-sm"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-on-accent" aria-hidden="true" />
                {/* {t('setup.step')} */}
                Step 1
              </span>
              <span className="font-mono text-mono-md text-on-surface-variant">BDT (৳)</span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
              <div className="w-full h-full bg-accent rounded-full" />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-on-surface text-balance">{/* {t('setup.title')} */}Shop Setup</h1>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">{/* {t('setup.subtitle')} */}Please provide your shop details.</p>
            </div>
          </header>

          {/* Setup Form Card */}
          <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl">
            {error && (
              <div
                role="alert"
                className="mb-gutter-lg p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-gutter-lg">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{/* t('settings.shopName') */}Shop Name</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bismillah General Store"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{/* t('setup.ownerName') */}Owner Name</span>
                <input
                  type="text"
                  placeholder="e.g. Tariqul Islam"
                  value={ownerName}
                  onChange={e => setOwnerName(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{/* t('common.phone') */}Phone</span>
                <div className="relative flex items-center">
                  <svg
                    className="w-4 h-4 absolute left-gutter-md text-on-surface-variant pointer-events-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="017XX-XXXXXX"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface tabular-nums placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{/* t('common.address') */}Address</span>
                <input
                  type="text"
                  placeholder="Market, Road, District"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
              </label>

              <button
                type="submit"
                disabled={busy || (typeof navigator !== 'undefined' && !navigator.onLine)}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change disabled:opacity-50"
              >
                <span className="font-label text-label-lg">
                  {busy ? 'Saving…' : 'Save & open dashboard'}
                </span>
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            </form>
          </section>
        </div>
      </main>
    </AuthGuard>
  );
}