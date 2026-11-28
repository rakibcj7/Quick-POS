import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import ProductEditForm from '@/components/ProductEditForm';

type Product = { id: string; name: string; category: string; sell_price: number; stock_qty: number; unit: string };

export default async function ProductEditPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) redirect('/login');

  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { data: product } = await supabase
    .from('products')
    .select('*')
    .eq('id', params.id)
    .eq('shop_id', shop.id)
    .maybeSingle() as { data: Product | null; error: any };

  if (!product) redirect('/products');

  const low = Number(product.stock_qty) <= 5;

  return (
    <AppShell title="Edit product" subtitle={product.name} back="/products">
      <div className="max-w-md w-full mx-auto">
        <div className="mb-gutter-lg flex justify-end">
          <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${low ? 'bg-error-container text-on-error-container' : 'bg-accent-container text-on-accent-container'}`}>
            {product.stock_qty} {low ? 'left' : 'in stock'}
          </span>
        </div>
        <ProductEditForm product={product} />
      </div>
    </AppShell>
  );
}