'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';

export default function SyncPill() {
  const [pending, setPending] = useState(0);
  const [connected, setConnected] = useState<boolean | null>(null);
  const supabase = createClient();

  useEffect(() => {
    let mounted = true;
    const fetchStatus = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user?.id) return;

        const { count } = await supabase
          .from('sales')
          .select('*', { head: true, count: 'exact' })
          .eq('shop_id', (await supabase.from('shops').select('id').eq('owner_id', session.user.id).maybeSingle()).data?.[0]?.id)
          .is('synced_at', null);

        if (mounted) setConnected(true);
      } catch {
        if (mounted) setConnected(false);
      }
    };
    fetchStatus();
    return () => { mounted = false; };
  }, [supabase]);

  if (connected === null) return <span className="text-xs text-gray-400">—</span>;
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${connected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
      {connected ? '● Synced' : '● Offline'}
    </span>
  );
}
