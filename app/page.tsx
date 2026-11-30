'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data }: any) => {
      if (!data.session) {
        router.replace('/login');
        return;
      }

      const userId = data.session.user.id;
      const { data: shop } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', userId)
        .maybeSingle();
      router.replace(shop ? '/dashboard' : '/setup');
    });
  }, [router]);

  return <LoadingSpinner />;
}