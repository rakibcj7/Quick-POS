'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProviders';
import { X } from 'lucide-react';

const STORAGE_KEY = 'qpos_offline_warning_seen';

export default function OfflineWarningDialog() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    if (!seen) setOpen(true);
  }, []);

  const close = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // localStorage may be unavailable in some environments
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-on-surface/60 flex items-center justify-center p-gutter-lg">
      <div role="dialog" aria-modal="true" aria-labelledby="offline-warning-title"
        className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-8 h-8 rounded-full bg-warning text-on-warning-container flex items-center justify-center shrink-0">
            <X className="w-4 h-4" aria-hidden="true" />
          </span>
          <h3 id="offline-warning-title" className="font-headline text-headline-lg text-on-surface">
            {t('offlineWarning.title')}
          </h3>
        </div>
        <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
          {t('offlineWarning.body')}
        </p>
        <button
          type="button"
          onClick={close}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
        >
          {t('offlineWarning.close')}
        </button>
      </div>
    </div>
  );
}
