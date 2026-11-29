'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloudOff, Upload, Check } from 'lucide-react';
import { pendingCount, subscribe, flush, getOps, retry, discard } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';

export default function SyncStatus() {
  const router = useRouter();
  const { t } = useApp();
  const [count, setCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const [online, setOnline] = useState(true);
  const [ops, setOps] = useState(getOps());
  const quarantined = ops.filter(op => op.quarantined);

  useEffect(() => {
    setCount(pendingCount());
    const unsub = subscribe(next => {
      setOps(next);
      setCount(next.filter(op => !op.quarantined).length);
    });
    return unsub;
  }, []);

  const upload = async () => {
    if (syncing || !navigator.onLine) return;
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

  const handleRetry = async (id: string) => {
    await retry(id);
  };

  const handleDiscard = async (id: string) => {
    await discard(id);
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

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (count === 0 && !justSynced) return null;

  if (justSynced) {
    return (
      <div className="fixed z-40 left-1/2 -translate-x-1/2 bottom-24 md:bottom-6">
        <div className="flex items-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-accent text-on-accent shadow-lg">
          <Check className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-md">{t('sync.allUploaded')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed z-40 left-1/2 -translate-x-1/2 bottom-24 md:bottom-6 w-[calc(100%-2rem)] max-w-md">
      <div className="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md rounded-full bg-warning-container border border-warning/30 shadow-lg">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <CloudOff className="w-5 h-5 text-warning shrink-0" aria-hidden="true" />
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-md text-on-warning-container truncate">
              {count} {count === 1 ? t('sync.changePending') : t('sync.changesPending')}
            </span>
            <span className="font-body text-body-sm text-on-warning-container/80 truncate">
              {quarantined.length > 0
                ? `${quarantined.length} ${quarantined.length === 1 ? t('sync.operationQuarantined') : t('sync.operationsQuarantined')}`
                : online
                  ? t('sync.savedReady')
                  : t('sync.savedReconnect')}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={upload}
          disabled={syncing || !online}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>{syncing ? t('sync.uploading') : t('sync.uploadNow')}</span>
        </button>
      </div>
      {quarantined.length > 0 && (
        <div className="mt-4 p-gutter-md rounded-lg bg-warning-container border border-warning/30">
          <h3 className="font-label text-label-md text-on-warning-container mb-2">
            {t('sync.quarantined')}
          </h3>
          <ul className="space-y-2">
            {quarantined.map(op => (
              <li key={op.id} className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <span className="font-body text-body-sm text-on-warning-container truncate">
                    {op.last_error ? `Error: ${op.last_error}` : t('sync.unknownError')}
                  </span>
                </div>
                <div className="flex gap-gutter-xs">
                  <button
                    onClick={() => handleRetry(op.id)}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm"
                  >
                    {t('sync.retry')}
                  </button>
                  <button
                    onClick={() => handleDiscard(op.id)}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-danger text-on-danger hover:bg-danger-hover font-label text-label-sm"
                  >
                    {t('sync.discard')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}