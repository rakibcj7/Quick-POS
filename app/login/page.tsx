'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/AppProviders';

function friendlyError(message: string, t: (k: string) => string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid email')) {
    return t('auth.errCredentials');
  }
  if (m.includes('email not confirmed') || m.includes('not confirmed')) {
    return t('auth.errEmailNotConfirmed');
  }
  if (m.includes('user already registered') || m.includes('already registered')) {
    return t('auth.errAlreadyRegistered');
  }
  if (m.includes('password should be at least') || m.includes('weak password')) {
    return t('auth.errWeakPassword');
  }
  if (m.includes('email') && m.includes('invalid')) {
    return t('auth.errInvalidEmail');
  }
  return message;
}

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  useEffect(() => {
    if (searchParams.get('recovery') === '1') {
      setError(t('auth.resetEmailSent'));
    }
  }, [searchParams, t]);

  const handleGoogle = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('auth.offlineFirstLogin'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(friendlyError(err.message, t));
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(t('auth.offlineFirstLogin'));
      return;
    }
    setError('');
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (error) throw error;
        // If the project has email confirmation turned off, signUp returns an
        // active session — log the user straight in. Otherwise fall back to the
        // "check your email" message.
        if (data.session) {
          // Register device for this session
          const { ensureDevice } = await import('@/lib/device');
          const device = await ensureDevice();
          if (device.status === 'conflict') {
            await supabase.auth.signOut();
            setError(t('auth.deviceConflict'));
            return;
          }
          if (device.status !== 'ok') {
            await supabase.auth.signOut();
            setError(t('auth.deviceSetupFailed'));
            return;
          }
          router.push('/setup');
          router.refresh();
        } else {
          setError(t('auth.accountCreated'));
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          // Register device for this session
          const { ensureDevice } = await import('@/lib/device');
          const device = await ensureDevice();
          if (device.status === 'conflict') {
            await supabase.auth.signOut();
            setError(t('auth.deviceConflict'));
            return;
          }
          if (device.status !== 'ok') {
            await supabase.auth.signOut();
            setError(t('auth.deviceSetupFailed'));
            return;
          }
          router.push('/setup');
          router.refresh();
        } else {
          setError(t('auth.accountCreated'));
        }
      }
    } catch (err: any) {
      setError(friendlyError(err.message, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center px-gutter-lg py-section sm:py-gutter-xl bg-background text-on-surface font-body antialiased">
      <div className="flex flex-col gap-gutter-xl">
        {/* Brand Header */}
        <header className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center">
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="20" height="14" x="2" y="5" rx="2" />
              <line x1="2" x2="22" y1="10" y2="10" />
            </svg>
          </div>
          <h1 className="font-headline text-headline-lg text-on-surface">Quick POS</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            {isRegister ? t('auth.createShopAccount') : t('auth.welcome')}
          </p>
        </header>

        {/* Auth Card */}
        <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm flex items-start gap-gutter-sm"
            >
              <svg className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
                <path d="M12 8v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Login / Register Toggle */}
          <div
            className="grid grid-cols-2 p-gutter-xs rounded-md bg-surface-container border border-outline-variant"
            role="tablist"
            aria-label={t('auth.authenticationMode')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => { setMode('login'); setError(''); }}
              className={`py-gutter-sm px-gutter-md rounded-sm font-label text-label-lg transition-colors duration-state-change ${
                !isRegister
                  ? 'bg-accent text-on-accent'
                  : 'text-on-surface'
              }`}
            >
              {t('auth.signIn')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => { setMode('register'); setError(''); }}
              className={`py-gutter-sm px-gutter-md rounded-sm font-label text-label-lg transition-colors duration-state-change ${
                isRegister
                  ? 'bg-accent text-on-accent'
                  : 'text-on-surface'
              }`}
            >
              {t('auth.createAccount')}
            </button>
          </div>

          {/* Form */}
          <form onSubmit={submit} className="flex flex-col gap-gutter-lg">
            {isRegister && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{t('auth.yourName')}</span>
                <input
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  placeholder={t('auth.namePlaceholder')}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
                <span className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
                  {t('auth.nameHint')}
                </span>
              </label>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{t('auth.email')}</span>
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
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
              </div>
              <span className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
                {isRegister ? t('auth.confirmEmail') : t('auth.magicLink')}
              </span>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">{t('auth.password')}</span>
                {!isRegister && (
                  <button type="button" onClick={async () => {
                    setError('');
                    if (!email) { setError(t('auth.enterEmailForReset')); return; }
                    setBusy(true);
                    try {
                      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/login` });
                      setError(error ? friendlyError(error.message, t) : t('auth.resetEmailSent'));
                    } catch (err: any) {
                      setError(friendlyError(err?.message || t('auth.callbackFailed'), t));
                    } finally {
                      setBusy(false);
                    }
                  }} disabled={busy} className="font-label text-label-sm text-primary hover:text-primary-hover disabled:opacity-50">
                    {t('auth.forgotPassword')}
                  </button>
                )}
              </div>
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
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  minLength={isRegister ? 6 : 1}
                  placeholder={isRegister ? t('auth.passwordPlaceholder') : t('auth.enterPassword')}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-md border border-outline-variant bg-surface pl-10 pr-10 py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  aria-pressed={showPassword}
                  className="absolute right-gutter-md text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:text-primary transition-colors duration-state-change"
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {isRegister && (
                <span className="font-body text-[0.72rem] text-on-surface-variant mt-gutter-xs">
                  {t('auth.passwordHint')}
                </span>
              )}
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change disabled:opacity-50"
            >
              <span className="font-label text-label-lg">
                {busy ? t('auth.pleaseWait') : isRegister ? t('auth.createAccount') : t('auth.signIn')}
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

          <div className="flex items-center gap-gutter-md">
            <div className="h-px flex-1 bg-outline-variant" />
            <span className="font-body text-body-sm text-on-surface-variant">{t('auth.or')}</span>
            <div className="h-px flex-1 bg-outline-variant" />
          </div>

          {/* Google Sign-in */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change disabled:opacity-50"
          >
            <span className="w-5 h-5 rounded-full bg-primary-container flex items-center justify-center font-headline text-label-md text-on-primary-container">
              G
            </span>
            <span className="font-label text-label-lg">{t('auth.google')}</span>
          </button>
        </section>
      </div>
    </main>
  );
}
