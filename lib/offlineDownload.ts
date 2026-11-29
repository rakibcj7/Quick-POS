import { createClient } from '@/utils/supabase/client';
import { cacheShop } from '@/lib/shop';
import { writeCache } from '@/lib/clientCache';

export type OfflineDownloadProgress = { completed: number; total: number };

export const OFFLINE_READY_KEY = 'qpos_offline_ready';

export async function downloadCoreData(onProgress?: (completed: number, total: number) => void) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in again');

  const { data: shop, error: shopError } = await supabase
    .from('shops').select('id, name').eq('owner_id', user.id).maybeSingle();
  if (shopError) throw shopError;
  if (!shop) throw new Error('Set up your shop first');

  cacheShop(shop);
  const shopId = shop.id;
  const tasks = [
    { key: `products:${shopId}`, name: 'products', promise: supabase.from('products').select('*').eq('shop_id', shopId).eq('archived', false).order('created_at', { ascending: false }) },
    { key: `customers:${shopId}`, name: 'customers', promise: supabase.from('customers').select('*').eq('shop_id', shopId).order('name') },
    { key: `sales:${shopId}`, name: 'sales', promise: supabase.from('sales').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }) },
    { key: `suppliers:${shopId}`, name: 'suppliers', promise: supabase.from('suppliers').select('*').eq('shop_id', shopId).order('name') },
    { key: `expenses:${shopId}`, name: 'expenses', promise: supabase.from('expenses').select('*').eq('shop_id', shopId).order('expense_date', { ascending: false }) },
  ];

  let completed = 0;
  for (const task of tasks) {
    const { data, error } = await task.promise;
    if (error) throw error;
    writeCache(task.key, data || []);
    completed++;
    onProgress?.(completed, tasks.length);
  }

  const [{ data: sales }, { data: products }, { data: expenses }, { data: customers }] = await Promise.all([
    supabase.from('sales').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
    supabase.from('products').select('*').eq('shop_id', shopId).eq('archived', false),
    supabase.from('expenses').select('*').eq('shop_id', shopId),
    supabase.from('customers').select('*').eq('shop_id', shopId),
  ]);
  writeCache(`dashboard:${shopId}`, { sales: sales || [], products: products || [], expenses: expenses || [], customers: customers || [] });

  const routes = ['/dashboard', '/sales', '/sales/new', '/products', '/products/new', '/customers', '/customers/new', '/expenses', '/suppliers', '/suppliers/new', '/reports', '/settings', '/more'];
  for (const route of routes) {
    await new Promise<void>((resolve) => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.style.display = 'none';
      frame.setAttribute('aria-hidden', 'true');
      frame.src = route;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        frame.remove();
        resolve();
      };
      frame.onload = () => window.setTimeout(finish, 500);
      window.setTimeout(finish, 2500);
      document.body.appendChild(frame);
    });
  }

  localStorage.setItem(OFFLINE_READY_KEY, new Date().toISOString());
  return { shopId, total: tasks.length };
}

export function isOfflineReady() {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(OFFLINE_READY_KEY));
}
