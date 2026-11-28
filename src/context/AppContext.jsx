import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import storage from '../services/storage.js';
import { generateId } from '../services/idGenerator.js';
import { supabase } from '../services/supabase.js';
import { useAuth } from './AuthContext.jsx';

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { user } = useAuth();
  const [shop, setShopState] = useState(null);
  const [syncSettings, setSyncSettingsState] = useState(() => storage.getSyncSettings());
  const [lastSyncAt, setLastSyncAt] = useState(() => storage.getSyncSettings().lastSyncAt);
  const [pendingCount, setPendingCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  // Recalculate pending records count and sync settings
  const refreshPendingCount = useCallback(() => {
    const count = storage.getPendingCount();
    setPendingCount(count);
    const settings = storage.getSyncSettings();
    setSyncSettingsState(settings);
    setLastSyncAt(settings.lastSyncAt || null);
    return count;
  }, []);

  // Save shop to storage and update context state
  const setShop = useCallback((data) => {
    const saved = storage.saveShop(data);
    setShopState(saved);
    setPendingCount(storage.getPendingCount());
    return saved;
  }, []);

  // Save sync settings to storage and update context state
  const updateSyncSettings = useCallback((newSettings) => {
    const updated = storage.saveSyncSettings(newSettings);
    setSyncSettingsState(updated);
    setLastSyncAt(updated.lastSyncAt || null);
    return updated;
  }, []);

  // Remove toast by id
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Add toast notification (auto-removes after 3 seconds)
  const addToast = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    const toast = { id, message, type };

    setToasts((prev) => [...prev, toast]);

    setTimeout(() => {
      removeToast(id);
    }, 3000);

    return id;
  }, [removeToast]);

  // Load shop from Supabase when user changes
  useEffect(() => {
    if (!user) {
      setShopState(null);
      return;
    }
    const loadShop = async () => {
      const { data } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (data) {
        // Sync to localStorage for offline use
        storage.saveShop({
          id: data.id,
          name: data.name,
          phone: data.phone,
          address: data.address,
          syncStatus: 'synced',
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        });
        setShopState(storage.getShop());
      } else {
        // No shop yet - will go to setup
        setShopState(null);
      }
    };
    loadShop();
  }, [user]);

  // Load sync settings and initial pending count on mount
  useEffect(() => {
    const initialSettings = storage.getSyncSettings();
    setSyncSettingsState(initialSettings);
    setLastSyncAt(initialSettings.lastSyncAt || null);
    setPendingCount(storage.getPendingCount());
  }, []);

  // Keep the pending badge accurate when another tab updates this device's data.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key?.startsWith('quickpos_')) refreshPendingCount();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshPendingCount]);

  const value = {
    shop,
    setShop,
    pendingCount,
    refreshPendingCount,
    syncSettings,
    updateSyncSettings,
    lastSyncAt,
    toasts,
    addToast,
    removeToast,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

export default AppContext;