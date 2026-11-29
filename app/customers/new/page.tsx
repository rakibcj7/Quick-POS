import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import AddCustomerFormPage from '@/components/AddCustomerFormPage';

export default async function NewCustomerPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const fromSale = from === 'sale';
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  return (
    <AppShell title="Add customer" subtitle={fromSale ? 'New sale' : 'Customers'} back={fromSale ? '/sales/new' : '/customers'}>
      <AddCustomerFormPage shopId={shop.id} fromSale={fromSale} />
    </AppShell>
  );
}