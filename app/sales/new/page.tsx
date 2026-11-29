import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import NewSaleCart from '@/components/NewSaleCart';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number };
type Customer = { id: string; name: string; phone: string; balance_due: number };

export default async function NewSalePage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const [productsRes, customersRes] = await Promise.all([
    supabase.from('products').select('*').eq('shop_id', shop.id).eq('archived', false).order('name') as { data: Product[] | null; error: any },
    supabase.from('customers').select('*').eq('shop_id', shop.id).order('name') as { data: Customer[] | null; error: any },
  ]);

  return (
    <AppShell title="New sale" subtitle="Ring up a customer" back="/sales" wide>
      <NewSaleCart shopId={shop.id} products={productsRes.data || []} customers={customersRes.data || []} />
    </AppShell>
  );
}