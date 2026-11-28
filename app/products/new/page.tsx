import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import ProductForm from '@/components/ProductForm';

export default async function ProductFormPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) redirect('/login');

  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  return (
    <AppShell title="Add product" subtitle="New inventory item" back="/products">
      <div className="max-w-md w-full mx-auto">
        <ProductForm shopId={shop.id} />
      </div>
    </AppShell>
  );
}