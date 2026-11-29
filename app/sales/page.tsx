import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import SalesList from '@/components/SalesList';

type Sale = { id: string; customer_name: string; total_amount: number; amount_given: number; item_count: number; payment_status: string; created_at: string };

export default async function SalesPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id, name').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { data: sales } = await supabase
    .from('sales')
    .select('*')
    .eq('shop_id', shop.id)
    .order('created_at', { ascending: false }) as { data: Sale[] | null; error: any };

  return (
    <AppShell title="Sales" subtitle={shop.name}>
      <SalesList shopId={shop.id} sales={sales || []} />
    </AppShell>
  );
}