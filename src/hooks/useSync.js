import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import syncEngine from '../services/syncEngine.js';
import { AppContext } from '../context/AppContext.jsx';

export function useSync() {
  const context = useContext(AppContext);
  const {
    shop,
    pendingCount = 0,
    syncSettings = {},
    updateSyncSettings,
    lastSyncAt = null,
    refreshPendingCount,
    addToast,
  } = context || {};

  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnected, setIsConnected] = useState(null);
  const lastTriggeredMinuteRef = useRef('');
  const shopIdRef = useRef(shop?.id);

  useEffect(() => {
    shopIdRef.current = shop?.id;
  }, [shop?.id]);

  // Check connection status against Supabase
  const checkConnectionStatus = useCallback(async () => {
    const connected = await syncEngine.checkConnection();
    setIsConnected(connected);
    return connected;
  }, []);

  // Upload pending data to Supabase
  const uploadNow = useCallback(async () => {
    if (isSyncing || !shopIdRef.current) {
      return { success: false, error: 'Sync already in progress or no shop' };
    }

    setIsSyncing(true);
    try {
      await syncEngine.pushPendingToSupabase(shopIdRef.current);
      setIsConnected(true);
      refreshPendingCount?.();

      const message = pendingCount > 0
        ? `Successfully synced ${pendingCount} records`
        : 'Data is already up to date';
      addToast?.(message, 'success');

      return { success: true, total: pendingCount };
    } catch (err) {
      setIsConnected(false);
      const errorMsg = err?.message || 'Sync failed';
      addToast?.(errorMsg, 'error');
      return { success: false, error: errorMsg };
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, pendingCount, refreshPendingCount, addToast]);

  // Pull data from Supabase (full sync)
  const pullNow = useCallback(async () => {
    if (!shopIdRef.current) {
      return { success: false, error: 'No shop' };
    }

    setIsSyncing(true);
    try {
      await syncEngine.pullFromSupabase(shopIdRef.current);
      refreshPendingCount?.();
      addToast?.('Data pulled from cloud', 'success');
      return { success: true };
    } catch (err) {
      const errorMsg = err?.message || 'Pull failed';
      addToast?.(errorMsg, 'error');
      return { success: false, error: errorMsg };
    } finally {
      setIsSyncing(false);
    }
  }, [refreshPendingCount, addToast]);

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

  // Set up scheduled sync: if syncMode is 'scheduled', use setInterval (every 60s)
  // to check if current time matches scheduledTime (HH:mm), and trigger uploadNow()
  useEffect(() => {
    if (syncSettings?.syncMode !== 'scheduled' || !syncSettings?.scheduledTime) {
      return;
    }

    const checkScheduledTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${hours}:${minutes}`;

      if (
        currentTime === syncSettings.scheduledTime &&
        lastTriggeredMinuteRef.current !== currentTime
      ) {
        lastTriggeredMinuteRef.current = currentTime;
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
    pullNow,
    checkConnectionStatus,
    updateSettings,
  };
}

export default useSync;