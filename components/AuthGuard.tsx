'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import LoadingSpinner from '@/components/LoadingSpinner';

type State = 'checking' | 'authed' | 'anon';

/**
 * Client-side auth gate. Reads the persisted Supabase session (works offline
 * from the stored cookie/localStorage) instead of hitting the network on every
 * navigation. Only redirects to /login when there is genuinely no session.
 */
export default function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }: any) => {
      if (!active) return;
      if (data.session) setState('authed');
      else {
        setState('anon');
        router.replace('/login');
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event: any, session: any) => {
      if (!active) return;
      if (session) setState('authed');
      else if (event === 'SIGNED_OUT') {
        setState('anon');
        router.replace('/login');
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  if (state === 'checking') return <LoadingSpinner />;
  if (state === 'anon') return null;
  return <>{children}</>;
}