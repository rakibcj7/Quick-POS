import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import ProductsList from '@/components/ProductsList';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number };

export default async function ProductsPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) redirect('/login');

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
      <ProductsList products={products || []} />
    </AppShell>
  );
}