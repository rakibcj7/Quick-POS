'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloudOff, Upload, Check } from 'lucide-react';
import { pendingCount, subscribe, flush, getOps } from '@/lib/outbox';

export default function SyncStatus() {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    setCount(pendingCount());
    const unsub = subscribe(ops => setCount(ops.length));
    return unsub;
  }, []);

  const upload = async () => {
    if (syncing) return;
    setSyncing(true);
    const res = await flush();
    setSyncing(false);
    if (res.ok > 0 && res.failed === 0 && pendingCount() === 0) {
      setJustSynced(true);
      setTimeout(() => setJustSynced(false), 2500);
      router.refresh();
    } else if (res.ok > 0) {
      router.refresh();
    }
  };

  // Auto-upload when back online and periodically while pending.
  useEffect(() => {
    const tryAuto = () => {
      if (navigator.onLine && pendingCount() > 0) upload();
    };
    window.addEventListener('online', tryAuto);
    const timer = setInterval(tryAuto, 30000);
    return () => {
      window.removeEventListener('online', tryAuto);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (count === 0 && !justSynced) return null;

  if (justSynced) {
    return (
      <div className="fixed z-40 left-1/2 -translate-x-1/2 bottom-24 md:bottom-6">
        <div className="flex items-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-accent text-on-accent shadow-lg">
          <Check className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-md">All changes uploaded</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed z-40 left-1/2 -translate-x-1/2 bottom-24 md:bottom-6 w-[calc(100%-2rem)] max-w-md">
      <div className="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md rounded-xl bg-warning-container border border-warning/30 shadow-lg">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <CloudOff className="w-5 h-5 text-warning shrink-0" aria-hidden="true" />
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-md text-on-warning-container truncate">
              {count} {count === 1 ? 'change' : 'changes'} pending
            </span>
            <span className="font-body text-body-sm text-on-warning-container/80 truncate">
              Saved on device — upload to stay updated
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={upload}
          disabled={syncing}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shrink-0 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>{syncing ? 'Uploading…' : 'Upload now'}</span>
        </button>
      </div>
    </div>
  );
}