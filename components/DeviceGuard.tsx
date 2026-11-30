'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { MonitorSmartphone, LogOut } from 'lucide-react';
import { ensureDevice, claimDevice, type DeviceState } from '@/lib/device';
import { useApp } from '@/components/AppProviders';

export default function DeviceGuard({ children }: { children: ReactNode }) {
  const { t } = useApp();
  const [state, setState] = useState<DeviceState | null>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const s = await ensureDevice();
      if (active) setState(s);
    };
    run();
    const onFocus = () => run();
    window.addEventListener('online', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('online', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const claim = async () => {
    setClaiming(true);
    const ok = await claimDevice();
    setClaiming(false);
    if (ok) setState({ status: 'ok' });
    else setState({ status: 'error' });
  };

  const retryCheck = async () => {
    setState(null);
    const next = await ensureDevice();
    setState(next);
  };

  return (
    <>
      {children}
      {(state?.status === 'conflict' || state?.status === 'error') && (
        <div className="fixed inset-0 z-[60] bg-on-surface/50 flex items-center justify-center p-gutter-lg">
          <section role="dialog" aria-modal="true" aria-labelledby="device-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <span className="w-12 h-12 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                <MonitorSmartphone className="w-6 h-6" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
              <h2 id="device-title" className="font-headline text-title-lg text-on-surface">{state.status === 'conflict' ? t('device.anotherActive') : t('device.checkFailed')}</h2>
                <p className="font-body text-body-sm text-on-surface-variant truncate">
                  {state.status === 'conflict' ? `${state.other.device_name} · ${new Date(state.other.last_seen).toLocaleString()}` : t('device.checkFailed')}
                </p>
              </div>
            </div>

            <p className="font-body text-body-md text-on-surface-variant">
              {state.status === 'conflict' ? t('device.description') : t('device.checkFailedDescription')}
            </p>

            <div className="flex flex-col gap-gutter-sm">
              {state.status === 'conflict' ? <button
                type="button"
                onClick={claim}
                disabled={claiming}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                {claiming ? t('device.loggingOut') : t('device.claim')}
              </button> : <button type="button" onClick={retryCheck} className="w-full py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg">{t('device.retryCheck')}</button>}
              <button
                type="button"
                onClick={async () => {
                  const { createClient } = await import('@/utils/supabase/client');
                  const supabase = createClient();
                  const { signOutCompletely } = await import('@/lib/signOut');
                  await signOutCompletely(supabase);
                  window.location.href = '/login';
                }}
                className="w-full py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg"
              >
                {t('device.signOut')}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
