import React, { useState } from 'react';
import { UploadCloud, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import SyncStatusPanel from './SyncStatusPanel';

export default function SyncPill() {
  const { pendingCount = 0 } = useApp() || {};
  const [isOpen, setIsOpen] = useState(false);

  const togglePanel = () => {
    setIsOpen((prev) => !prev);
  };

  const closePanel = () => {
    setIsOpen(false);
  };

  const isPending = pendingCount > 0;

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={togglePanel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`sync-pill ${
          isPending ? 'sync-pill-pending' : 'sync-pill-synced'
        }`}
      >
        {isPending ? (
          <>
            <UploadCloud className="w-3.5 h-3.5 text-pending-dark" aria-hidden="true" />
            <span>{pendingCount} &uarr;</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" aria-hidden="true" />
            <span>Synced</span>
          </>
        )}
      </button>

      {isOpen && <SyncStatusPanel onClose={closePanel} />}
    </div>
  );
}
