'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useRef, useState } from 'react';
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
  const callbackStarted = useRef(false);
  const callbackActive = useRef(false);

  useEffect(() => {
    // React Strict Mode replays effects in development. Exchanging a PKCE code
    // twice consumes the one-time verifier on the first call and makes the
    // second call fail with "code verifier not found".
    callbackActive.current = true;
    if (callbackStarted.current) {
      return () => { callbackActive.current = false; };
    }
    callbackStarted.current = true;
    const handleAuth = async () => {
      try {
        const code = searchParams.get('code');
        const authError = searchParams.get('error_description') || searchParams.get('error');
        const next = searchParams.get('next');
        if (authError) {
          if (callbackActive.current) setErrorMessage(authError);
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            if (callbackActive.current) setErrorMessage(error.message);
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
          if (callbackActive.current) setErrorMessage(error?.message || t('auth.callbackFailed'));
          return;
        }

        const { data: shop, error: shopError } = await supabase
          .from('shops')
          .select('id')
          .eq('owner_id', user.id)
          .maybeSingle();
        if (shopError) {
          if (callbackActive.current) setErrorMessage(shopError.message);
          return;
        }

        router.replace(shop ? '/dashboard' : '/setup');
      } catch {
        if (callbackActive.current) setErrorMessage(t('auth.callbackFailed'));
      }
    };
    handleAuth();
    return () => { callbackActive.current = false; };
  }, [supabase, router, searchParams]);

  if (errorMessage) return <main className="min-h-[100dvh] flex items-center justify-center p-gutter-lg bg-background"><section className="w-full max-w-md rounded-xl border border-outline-variant bg-surface p-gutter-xl"><p role="alert" className="mb-gutter-lg text-body-md text-error">{errorMessage}</p><Link href="/login" className="inline-flex rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary">{t('auth.backToSignIn')}</Link></section></main>;
  return <LoadingSpinner />;
}
