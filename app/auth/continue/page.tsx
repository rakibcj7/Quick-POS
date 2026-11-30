'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';
import Link from 'next/link';
import { useApp } from '@/components/AppProviders';

export default function AuthContinuePage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useApp();
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const callbackError = searchParams.get('error');
    if (callbackError) {
      setErrorMessage(callbackError === 'callback_failed' ? t('auth.callbackFailed') : callbackError);
      return;
    }

    let active = true;
    const finishSignIn = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) {
          if (active) setErrorMessage(error?.message || t('auth.callbackFailed'));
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

    void finishSignIn();
    return () => { active = false; };
  }, [supabase, router, searchParams, t]);

  if (errorMessage) {
    return (
      <main className="min-h-[100dvh] flex items-center justify-center p-gutter-lg bg-background">
        <section className="w-full max-w-md rounded-xl border border-outline-variant bg-surface p-gutter-xl">
          <p role="alert" className="mb-gutter-lg text-body-md text-error">{errorMessage}</p>
          <Link href="/login" className="inline-flex rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary">
            {t('auth.backToSignIn')}
          </Link>
        </section>
      </main>
    );
  }

  return <LoadingSpinner />;
}
