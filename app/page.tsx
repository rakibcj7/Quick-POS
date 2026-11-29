'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }: any) => {
      if (data.session) router.replace('/dashboard');
      else router.replace('/login');
    });
  }, [router]);

  return <LoadingSpinner />;
}