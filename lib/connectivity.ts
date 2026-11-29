'use client';

import { useEffect, useState } from 'react';
import { pendingCount, subscribe } from '@/lib/outbox';

export function useConnectivity() {
  const [online, setOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [pending, setPending] = useState(0);

  useEffect(() => {
    setPending(pendingCount());
    const update = () => setOnline(navigator.onLine);
    const unsub = subscribe(ops => setPending(ops.length));
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => {
      unsub();
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return { online, pending };
}
