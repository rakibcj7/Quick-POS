/**
 * LocalStorage CRUD Service for Quick POS
 * Offline-first architecture. All user data is stored locally with 'quickpos_' prefix.
 */

import { generateId } from './idGenerator.js';

let storageScope = 'default';
const PREFIX = 'quickpos_';

export function setStorageScope(scope, migrateLegacy = false) {
  const nextScope = String(scope || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  if (nextScope === storageScope) return;
  if (migrateLegacy && storageScope === 'default') {
    const legacyPrefix = `${PREFIX}default_`;
    const oldPrefix = PREFIX;
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(oldPrefix) || key.startsWith(legacyPrefix) || key === `${PREFIX}auth_session`) continue;
      const destination = `${legacyPrefix}${key.slice(oldPrefix.length)}`;
      if (localStorage.getItem(destination) === null) localStorage.setItem(destination, localStorage.getItem(key));
    }
  }
  storageScope = nextScope;
}

export const SYNC_ENTITIES = [
  'products',
  'customers',
  'sales',
  'sale_items',
  'payments',
  'expenses',
];

const DEFAULT_SYNC_SETTINGS = {
  syncMode: 'manual',
  scheduledTime: '23:00',
  lastSyncAt: null,
  reminderEnabled: true,
  reminderThreshold: 20,
};

function getKey(entity) {
  return `${PREFIX}${storageScope}_${entity}`;
}

/**
 * Retrieve all records for an entity
 * @param {string} entity
 * @returns {Array}
 */
export function getAll(entity) {
  try {
    const raw = localStorage.getItem(getKey(entity));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(`Error reading ${entity} from localStorage:`, err);
    return [];
  }
}

/**
 * Find record by id
 * @param {string} entity
 * @param {string} id
 * @returns {object|null}
 */
export function getById(entity, id) {
  const records = getAll(entity);
  return records.find((item) => item.id === id) || null;
}

/**
 * Save entire records array for an entity
 * @param {string} entity
 * @param {Array} records
 */
export function save(entity, records) {
  try {
    localStorage.setItem(getKey(entity), JSON.stringify(records || []));
  } catch (err) {
    console.error(`Error saving ${entity} to localStorage:`, err);
  }
}

/**
 * Add a new record to an entity
 * Generates client-side id, sets syncStatus='pending', syncedAt=null, createdAt/updatedAt
 * @param {string} entity
 * @param {object} record
 * @returns {object} The created record
 */
export function add(entity, record) {
  const records = getAll(entity);
  const now = new Date().toISOString();

  // Normalize prefix for ID generation (e.g. 'products' -> 'product', 'sales' -> 'sale')
  let idPrefix = entity;
  if (idPrefix.endsWith('ies')) {
    idPrefix = idPrefix.slice(0, -3) + 'y';
  } else if (idPrefix.endsWith('s') && !idPrefix.endsWith('ss')) {
    idPrefix = idPrefix.slice(0, -1);
  }

  const newRecord = {
    ...record,
    id: record?.id || generateId(idPrefix),
    syncStatus: 'pending',
    syncedAt: null,
    createdAt: record?.createdAt || now,
    updatedAt: now,
  };

  records.push(newRecord);
  save(entity, records);
  return newRecord;
}

/**
 * Update an existing record by id
 * Merges updates, updates updatedAt timestamp, marks syncStatus='pending'
 * @param {string} entity
 * @param {string} id
 * @param {object} updates
 * @returns {object|null} The updated record or null if not found
 */
export function update(entity, id, updates) {
  const records = getAll(entity);
  const index = records.findIndex((item) => item.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updatedRecord = {
    ...records[index],
    ...updates,
    id, // Preserve original id
    updatedAt: now,
    syncStatus: 'pending',
  };

  records[index] = updatedRecord;
  save(entity, records);
  return updatedRecord;
}

/**
 * Remove record by id
 * @param {string} entity
 * @param {string} id
 * @returns {boolean}
 */
export function remove(entity, id) {
  const records = getAll(entity);
  const filtered = records.filter((item) => item.id !== id);
  save(entity, filtered);
  return true;
}

/**
 * Get single shop record from 'quickpos_shop'
 * @returns {object|null}
 */
export function getShop() {
  const shops = getAll('shop');
  return shops.length > 0 ? shops[0] : null;
}

/**
 * Save shop data as a single-item array in 'quickpos_shop'
 * @param {object} data
 * @returns {object} Saved shop object
 */
export function saveShop(data) {
  const existing = getShop();
  const now = new Date().toISOString();

  const shopRecord = {
    ...existing,
    ...data,
    id: data?.id || existing?.id || generateId('shop'),
    syncStatus: 'pending',
    updatedAt: now,
    createdAt: existing?.createdAt || data?.createdAt || now,
  };

  save('shop', [shopRecord]);
  return shopRecord;
}

/**
 * Count all records with syncStatus='pending' across all sync entities + shop
 * @returns {number}
 */
export function getPendingCount() {
  let count = 0;
  for (const entity of SYNC_ENTITIES) {
    const records = getAll(entity);
    count += records.filter((item) => item.syncStatus === 'pending').length;
  }
  const shop = getShop();
  if (shop && shop.syncStatus === 'pending') {
    count += 1;
  }
  return count;
}

/**
 * Return an object grouped by entity with only pending records
 * @returns {object} e.g. { products: [...], customers: [...], ... }
 */
export function getPendingRecords() {
  const pending = {};
  for (const entity of SYNC_ENTITIES) {
    pending[entity] = getAll(entity).filter((item) => item.syncStatus === 'pending');
  }
  const shop = getShop();
  if (shop && shop.syncStatus === 'pending') {
    pending.shop = [shop];
  }
  return pending;
}

/**
 * Mark specified records as synced by id
 * @param {string} entity
 * @param {string[]} ids
 */
export function markSynced(entity, ids) {
  if (!ids || ids.length === 0) return;
  const idSet = new Set(ids);
  const now = new Date().toISOString();

  if (entity === 'shop') {
    const shop = getShop();
    if (shop && idSet.has(shop.id)) {
      save('shop', [{ ...shop, syncStatus: 'synced', syncedAt: now }]);
    }
    return;
  }

  const records = getAll(entity);
  const updatedRecords = records.map((record) => {
    if (idSet.has(record.id)) {
      return {
        ...record,
        syncStatus: 'synced',
        syncedAt: now,
      };
    }
    return record;
  });

  save(entity, updatedRecords);
}

/**
 * Mark all pending records across all entities as synced
 */
export function markAllSynced() {
  const now = new Date().toISOString();
  for (const entity of SYNC_ENTITIES) {
    const records = getAll(entity);
    const updated = records.map((record) => {
      if (record.syncStatus === 'pending') {
        return { ...record, syncStatus: 'synced', syncedAt: now };
      }
      return record;
    });
    save(entity, updated);
  }

  const shop = getShop();
  if (shop && shop.syncStatus === 'pending') {
    save('shop', [{ ...shop, syncStatus: 'synced', syncedAt: now }]);
  }
}

/**
 * Get sync settings from 'quickpos_sync_settings'
 * @returns {object}
 */
export function getSyncSettings() {
  try {
    const raw = localStorage.getItem(getKey('sync_settings'));
    if (!raw) return { ...DEFAULT_SYNC_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SYNC_SETTINGS, ...parsed };
  } catch (err) {
    console.error('Error reading sync settings from localStorage:', err);
    return { ...DEFAULT_SYNC_SETTINGS };
  }
}

/**
 * Save sync settings to 'quickpos_sync_settings'
 * @param {object} settings
 * @returns {object}
 */
export function saveSyncSettings(settings) {
  try {
    const current = getSyncSettings();
    const merged = { ...current, ...settings };
    localStorage.setItem(getKey('sync_settings'), JSON.stringify(merged));
    return merged;
  } catch (err) {
    console.error('Error saving sync settings to localStorage:', err);
    return getSyncSettings();
  }
}

/**
 * Remove all 'quickpos_' keys from localStorage
 */
export function clearAll() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`${PREFIX}${storageScope}_`)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch (err) {
    console.error('Error clearing Quick POS localStorage:', err);
  }
}

export const storage = {
  getAll,
  getById,
  save,
  add,
  update,
  remove,
  getShop,
  saveShop,
  getPendingCount,
  getPendingRecords,
  markSynced,
  markAllSynced,
  getSyncSettings,
  saveSyncSettings,
  clearAll,
  setStorageScope,
  SYNC_ENTITIES,
};

export default storage;
