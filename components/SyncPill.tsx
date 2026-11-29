'use client';

import { useApp } from '@/components/AppProviders';
import { useConnectivity } from '@/lib/connectivity';

export default function SyncPill() {
  const { online, pending } = useConnectivity();
  const { t } = useApp();
  return (
    <button
      type="button"
      className={`px-gutter-md py-gutter-xs rounded-full text-label-sm font-label transition-colors duration-state-change ${online ? 'bg-accent-container text-on-accent-container' : 'bg-error-container text-on-error-container'}`}
      aria-label={online ? `${pending} ${t('sync.pending')}` : t('sync.appOffline')}
      onClick={() => window.dispatchEvent(new CustomEvent('qpos:sync-details'))}
    >
      <span aria-live="polite">{online ? (pending > 0 ? `● ${pending} ${t('sync.pending')}` : `● ${t('sync.synced')}`) : `● ${t('sync.offline')}`}</span>
    </button>
  );
}
