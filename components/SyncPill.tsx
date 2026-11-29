'use client';

import { useConnectivity } from '@/lib/connectivity';

export default function SyncPill() {
  const { online, pending } = useConnectivity();
  return (
    <button
      type="button"
      className={`px-gutter-md py-gutter-xs rounded-full text-label-sm font-label transition-colors duration-state-change ${online ? 'bg-accent-container text-on-accent-container' : 'bg-error-container text-on-error-container'}`}
      aria-label={online ? `${pending} changes pending` : 'App is offline'}
      onClick={() => window.dispatchEvent(new CustomEvent('qpos:sync-details'))}
    >
      <span aria-live="polite">{online ? (pending > 0 ? `● ${pending} pending` : '● Synced') : '● Offline'}</span>
    </button>
  );
}
