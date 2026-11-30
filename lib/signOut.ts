'use client';

import { clearCache } from '@/lib/clientCache';
import { clear as clearOutbox } from '@/lib/outbox';
import { resetShop } from '@/lib/shop';

export async function signOutCompletely(supabase: any): Promise<void> {
  try {
    await supabase.auth.signOut();
  } finally {
    resetShop();
    clearCache();
    clearOutbox();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('qpos_shop');
      window.localStorage.removeItem('qpos_shop_photo');
      window.localStorage.removeItem('qpos_account_id');
      window.localStorage.removeItem('qpos_device_id');
      window.dispatchEvent(new StorageEvent('storage', { key: 'qpos:signout', newValue: String(Date.now()) }));
    }
  }
}
