'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function AuthCallbackPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleAuth = async () => {
      const code = searchParams.get('code');

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          router.replace('/login?error=callback_failed');
          return;
        }
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (error || !user) {
        router.replace('/login?error=callback_failed');
        return;
      }

      // Register device for this new session
      const { ensureDevice } = await import('@/lib/device');
      await ensureDevice();

      const { data: shop } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      router.replace(shop ? '/dashboard' : '/setup');
    };
    handleAuth();
  }, [supabase, router, searchParams]);

  return <LoadingSpinner />;
}
