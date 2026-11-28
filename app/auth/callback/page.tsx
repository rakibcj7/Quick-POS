'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function AuthCallbackPage() {
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      const { error } = await supabase.auth.getSession();
      if (error) {
        router.push('/login?error=callback_failed');
        return;
      }
      router.push('/dashboard');
    };
    handleAuth();
  }, [supabase, router]);

  return <LoadingSpinner />;
}
