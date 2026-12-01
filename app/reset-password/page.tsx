'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useApp } from '@/components/AppProviders';
import { createClient } from '@/utils/supabase/client';

type PageState = 'checking' | 'ready' | 'invalid' | 'saved';

function friendlyError(message: string, t: (key: string) => string) {
  const lower = message.toLowerCase();
  if (lower.includes('password') && (lower.includes('weak') || lower.includes('at least'))) {
    return t('auth.errWeakPassword');
  }
  if (lower.includes('expired') || lower.includes('invalid') || lower.includes('session')) {
    return t('auth.resetLinkInvalid');
  }
  return message;
}

export default function ResetPasswordPage() {
  const supabase = createClient();
  const router = useRouter();
  const { t } = useApp();
  const [pageState, setPageState] = useState<PageState>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then((result: { data: { session: unknown }; error: unknown }) => {
      if (!active) return;
      setPageState(!result.error && result.data.session ? 'ready' : 'invalid');
    }).catch(() => {
      if (active) setPageState('invalid');
    });
    return () => { active = false; };
  }, [supabase]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(t('auth.errWeakPassword'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      return;
    }

    setBusy(true);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        setPageState('invalid');
        return;
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPageState('saved');
      await supabase.auth.signOut();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('auth.callbackFailed');
      setError(friendlyError(message, t));
    } finally {
      setBusy(false);
    }
  };

  if (pageState === 'checking') return <LoadingSpinner />;

  return (
    <main className="min-h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center px-gutter-lg py-section sm:py-gutter-xl bg-background text-on-surface font-body antialiased">
      <div className="flex flex-col gap-gutter-xl">
        <header className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center" aria-hidden="true">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="11" x="3" y="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 className="font-headline text-headline-lg text-on-surface">Quick POS</h1>
          <p className="font-body text-body-sm text-on-surface-variant">{t('auth.resetPasswordTitle')}</p>
        </header>

        <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-lg">
          {error && <p role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">{error}</p>}

          {pageState === 'invalid' ? (
            <>
              <p className="text-body-md text-on-surface-variant">{t('auth.resetLinkInvalid')}</p>
              <Link href="/login" className="inline-flex justify-center rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary">{t('auth.backToSignIn')}</Link>
            </>
          ) : pageState === 'saved' ? (
            <>
              <p role="status" className="text-body-md text-success">{t('auth.passwordUpdated')}</p>
              <Link href="/login" className="inline-flex justify-center rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary">{t('auth.backToSignIn')}</Link>
            </>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-gutter-lg">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{t('auth.newPassword')}</span>
                <input type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                <span className="font-body text-[0.72rem] text-on-surface-variant">{t('auth.passwordHint')}</span>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">{t('auth.confirmNewPassword')}</span>
                <input type="password" autoComplete="new-password" required minLength={6} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
              </label>
              <button type="submit" disabled={busy} className="w-full rounded-md bg-primary px-gutter-lg py-gutter-md font-label text-label-lg text-on-primary hover:bg-primary-hover disabled:opacity-50">
                {busy ? t('auth.pleaseWait') : t('auth.saveNewPassword')}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
