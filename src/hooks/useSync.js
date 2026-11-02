/**
 * Custom Hook: useSync
 * Handles manual and scheduled data synchronization with backend MongoDB,
 * network connectivity status, and sync reminders.
 */

import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import syncEngine from '../services/syncEngine.js';
import { AppContext } from '../context/AppContext.jsx';

let lastScheduledTriggerKey = '';

export function useSync() {
  const context = useContext(AppContext);
  const {
    pendingCount = 0,
    syncSettings = {},
    updateSyncSettings,
    lastSyncAt = null,
    refreshPendingCount,
    addToast,
  } = context || {};

  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnected, setIsConnected] = useState(null);
  const syncingRef = useRef(false);

  // Check connection status against backend API
  const checkConnectionStatus = useCallback(async () => {
    const connected = await syncEngine.checkConnection();
    setIsConnected(connected);
    return connected;
  }, []);

  // Upload pending data now
  const uploadNow = useCallback(async () => {
    if (syncingRef.current) {
      return { success: false, error: 'Sync already in progress' };
    }

    syncingRef.current = true;
    setIsSyncing(true);
    try {
      const result = await syncEngine.uploadPending();

      if (result.success) {
        setIsConnected(true);
        refreshPendingCount?.();

        const message =
          result.total > 0
            ? `Successfully synced ${result.total} records`
            : 'Data is already up to date';
        addToast?.(message, 'success');
      } else {
        setIsConnected(false);
        addToast?.(result.error || 'Sync failed. Please check connection.', 'error');
      }

      return result;
    } catch (err) {
      setIsConnected(false);
      const errorMsg = err?.message || 'Sync failed';
      addToast?.(errorMsg, 'error');
      return { success: false, error: errorMsg };
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [isSyncing, refreshPendingCount, addToast]);

  // Update sync settings via context
  const updateSettings = useCallback(
    (newSettings) => {
      if (updateSyncSettings) {
        return updateSyncSettings(newSettings);
      }
      return newSettings;
    },
    [updateSyncSettings]
  );

  // Check connection on mount and listen to window online/offline events
  useEffect(() => {
    checkConnectionStatus();

    const handleOnline = () => {
      checkConnectionStatus();
    };

    const handleOffline = () => {
      setIsConnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkConnectionStatus]);

  // Schedule a single app-level timer so routes cannot trigger duplicate uploads.
  useEffect(() => {
    if (syncSettings?.syncMode !== 'scheduled' || !syncSettings?.scheduledTime) {
      return;
    }

    const checkScheduledTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${hours}:${minutes}`;

      const today = now.toLocaleDateString('en-CA');
      const triggerKey = `${today} ${currentTime}`;
      if (currentTime === syncSettings.scheduledTime && lastScheduledTriggerKey !== triggerKey) {
        lastScheduledTriggerKey = triggerKey;
        uploadNow();
      }
    };

    // Check immediately and then every minute
    checkScheduledTime();
    const intervalId = setInterval(checkScheduledTime, 60000);

    return () => {
      clearInterval(intervalId);
    };
  }, [syncSettings?.syncMode, syncSettings?.scheduledTime, uploadNow]);

  return {
    pendingCount,
    syncSettings,
    isSyncing,
    isConnected,
    lastSyncAt,
    uploadNow,
    checkConnectionStatus,
    updateSettings,
  };
}

export default useSync;
