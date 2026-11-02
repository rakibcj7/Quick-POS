/**
 * Sync Engine Service
 * Uploads pending localStorage data to MongoDB via the backend API.
 */

import storage from './storage.js';
import { getAccessToken } from './authSession.js';

/**
 * Check if the backend server is reachable
 * @returns {Promise<boolean>}
 */
export async function checkConnection() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch('/api/sync/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-cache',
    });

    clearTimeout(timeoutId);
    if (!response.ok) return false;
    const status = await response.json().catch(() => ({}));
    return status.connected === true;
  } catch (err) {
    return false;
  }
}

/**
 * Upload all pending records from localStorage to MongoDB
 * @returns {Promise<{ success: boolean, total?: number, syncedAt?: string, error?: string }>}
 */
export async function uploadPending() {
  try {
    const pendingRecords = storage.getPendingRecords();

    // Calculate total count of pending items
    let total = 0;
    for (const key of Object.keys(pendingRecords)) {
      if (Array.isArray(pendingRecords[key])) {
        total += pendingRecords[key].length;
      }
    }

    // If nothing to sync, update lastSyncAt timestamp and return success immediately
    if (total === 0) {
      const syncedAt = new Date().toISOString();
      const currentSettings = storage.getSyncSettings();
      storage.saveSyncSettings({ ...currentSettings, lastSyncAt: syncedAt });
      return { success: true, total: 0, syncedAt };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch('/api/sync/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getAccessToken()}`,
      },
      body: JSON.stringify({
        ...pendingRecords,
        records: pendingRecords,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = `Sync failed (HTTP ${response.status})`;
      try {
        const errorData = await response.json();
        if (errorData?.message) {
          errorMessage = errorData.message;
        } else if (errorData?.error) {
          errorMessage = errorData.error;
        }
      } catch (parseErr) {
        // Fallback to HTTP status message
      }
      return { success: false, error: errorMessage };
    }

    const responseData = await response.json().catch(() => ({}));
    if (responseData?.success === false) {
      return { success: false, error: responseData.message || responseData.error || 'The server could not upload all records.' };
    }

    // Mark all pending records as synced in localStorage
    for (const [entity, records] of Object.entries(pendingRecords)) {
      if (Array.isArray(records) && records.length > 0) {
        const ids = records.map((r) => r.id);
        storage.markSynced(entity, ids);
      }
    }

    const syncedAt = new Date().toISOString();
    const currentSettings = storage.getSyncSettings();
    storage.saveSyncSettings({ ...currentSettings, lastSyncAt: syncedAt });

    return {
      success: true,
      total,
      syncedAt,
    };
  } catch (err) {
    return {
      success: false,
      error: err?.message || 'Network error occurred during sync',
    };
  }
}

export const syncEngine = {
  checkConnection,
  uploadPending,
};

export default syncEngine;
