import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import ProductForm from '@/components/ProductForm';

export default async function ProductFormPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const fromSale = from === 'sale';
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  return (
    <AppShell title="Add product" subtitle={fromSale ? 'New sale' : 'New inventory item'} back={fromSale ? '/sales/new' : '/products'}>
      <div className="max-w-md w-full mx-auto">
        <ProductForm shopId={shop.id} fromSale={fromSale} />
      </div>
    </AppShell>
  );
}