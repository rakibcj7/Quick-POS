import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2, X, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSync } from '../hooks/useSync';
import { timeAgo } from '../utils/format';

export default function SyncStatusPanel({ onClose, onUploadNow }) {
  const appContext = useApp();
  const syncHook = useSync();

  const pendingCount = appContext?.pendingCount ?? syncHook?.pendingCount ?? 0;
  const lastSyncAt = appContext?.lastSyncAt ?? syncHook?.lastSyncAt ?? null;
  const isSyncing = syncHook?.isSyncing || false;
  const isConnected = syncHook?.isConnected;

  const handleUpload = async () => {
    if (isSyncing || pendingCount === 0) return;
    if (onUploadNow) {
      await onUploadNow();
    } else if (syncHook?.uploadNow) {
      await syncHook.uploadNow();
    }
  };

  const formattedLastSync = lastSyncAt ? timeAgo(lastSyncAt) : 'Never synced';

  return (
    <>
      {/* Invisible backdrop to capture outside clicks */}
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 p-4 animate-in fade-in slide-in-from-top-2 duration-150"
        role="dialog"
        aria-label="Sync Status"
      >
        {/* Header row */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <span className="text-sm font-bold text-gray-900">Sync Status</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Close sync panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content details */}
        <div className="py-3 space-y-2.5 text-xs text-gray-600">
          {/* Pending uploads */}
          <div className="flex items-center justify-between">
            <span className="font-medium">Pending uploads:</span>
            <div className="flex items-center gap-1.5 font-semibold">
              <span
                className={`w-2 h-2 rounded-full ${
                  pendingCount > 0 ? 'bg-pending animate-pulse' : 'bg-green-500'
                }`}
              />
              <span className={pendingCount > 0 ? 'text-pending-dark' : 'text-green-700'}>
                {pendingCount} {pendingCount === 1 ? 'record' : 'records'}
              </span>
            </div>
          </div>

          {/* Last synced */}
          <div className="flex items-center justify-between">
            <span className="font-medium">Last synced:</span>
            <span className="text-gray-700 font-medium">{formattedLastSync}</span>
          </div>

          {/* Connection status */}
          <div className="flex items-center justify-between">
            <span className="font-medium">Connection:</span>
            <span className="font-medium flex items-center gap-1">
              {isConnected === true && (
                <span className="text-green-600">🟢 Connected</span>
              )}
              {isConnected === false && (
                <span className="text-red-600">🔴 Disconnected</span>
              )}
              {isConnected === null && (
                <span className="text-yellow-600">🟡 Checking...</span>
              )}
            </span>
          </div>
        </div>

        {/* Action button */}
        <div className="pt-2 pb-1">
          <button
            type="button"
            onClick={handleUpload}
            disabled={isSyncing || pendingCount === 0}
            className="btn-primary w-full text-xs py-2.5"
          >
            {isSyncing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Syncing data...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Upload Now</span>
              </>
            )}
          </button>
        </div>

        {/* Settings link */}
        <div className="pt-2 text-center border-t border-gray-100 mt-2">
          <Link
            to="/settings"
            onClick={onClose}
            className="text-xs text-primary-600 hover:text-primary-700 font-medium inline-flex items-center gap-1 transition-colors"
          >
            Sync Settings &rarr;
          </Link>
        </div>
      </div>
    </>
  );
}
