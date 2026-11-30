'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';
import Link from 'next/link';
import { useApp } from '@/components/AppProviders';

export default function AuthCallbackPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useApp();
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    const handleAuth = async () => {
      try {
        const code = searchParams.get('code');
        const authError = searchParams.get('error_description') || searchParams.get('error');
        const next = searchParams.get('next');
        if (authError) {
          if (active) setErrorMessage(authError);
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            if (active) setErrorMessage(error.message);
            return;
          }
        }

        // Password recovery links should not silently enter the POS. Return to
        // sign-in so the user can continue the reset flow without a dead spinner.
        if (next === '/login') {
          router.replace('/login?recovery=1');
          return;
        }

        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error || !user) {
          if (active) setErrorMessage(error?.message || t('auth.callbackFailed'));
          return;
        }

        // Register device for this new session
        const { ensureDevice } = await import('@/lib/device');
        const device = await ensureDevice();
        if (device.status === 'conflict') {
          await supabase.auth.signOut();
          if (active) setErrorMessage(t('auth.deviceConflict'));
          return;
        }
        if (device.status !== 'ok') {
          await supabase.auth.signOut();
          if (active) setErrorMessage(t('auth.deviceSetupFailed'));
          return;
        }

        const { data: shop, error: shopError } = await supabase
          .from('shops')
          .select('id')
          .eq('owner_id', user.id)
          .maybeSingle();
        if (shopError) {
          if (active) setErrorMessage(shopError.message);
          return;
        }

        router.replace(shop ? '/dashboard' : '/setup');
      } catch {
        if (active) setErrorMessage(t('auth.callbackFailed'));
      }
    };
    handleAuth();
    return () => { active = false; };
  }, [supabase, router, searchParams]);

  if (errorMessage) return <main className="min-h-[100dvh] flex items-center justify-center p-gutter-lg bg-background"><section className="w-full max-w-md rounded-xl border border-outline-variant bg-surface p-gutter-xl"><p role="alert" className="mb-gutter-lg text-body-md text-error">{errorMessage}</p><Link href="/login" className="inline-flex rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary">{t('auth.backToSignIn')}</Link></section></main>;
  return <LoadingSpinner />;
}
