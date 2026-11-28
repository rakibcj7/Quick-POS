import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import CustomersView from '@/components/CustomersView';

type Customer = { id: string; name: string; phone: string; balance_due: number; preferred_app: string | null; photo_url: string | null };

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) redirect('/login');

  const { data: shop } = await supabase.from('shops').select('id, name').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { data: customers } = await supabase
    .from('customers')
    .select('*')
    .eq('shop_id', shop.id)
    .order('name') as { data: Customer[] | null; error: any };

  return (
    <AppShell title="Customers" subtitle="More" back="/more">
      <CustomersView shopId={shop.id} customers={customers || []} />
    </AppShell>
  );
}