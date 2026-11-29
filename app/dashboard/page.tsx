import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import DashboardView from '@/components/DashboardView';

export default async function DashboardPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id, name').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  return (
    <AppShell title="Dashboard" subtitle="Overview" wide>
      <DashboardView shopId={shop.id} shopName={shop.name} />
    </AppShell>
  );
}