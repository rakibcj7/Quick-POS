import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import ProductsList from '@/components/ProductsList';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams;
  const initialFilter = filter === 'low' ? 'Low stock' : 'All';
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id, name').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('shop_id', shop.id)
    .eq('archived', false)
    .order('created_at', { ascending: false }) as { data: Product[] | null; error: any };

  return (
    <AppShell title="Products" subtitle={shop.name}>
      <ProductsList shopId={shop.id} products={products || []} initialFilter={initialFilter} />
    </AppShell>
  );
}