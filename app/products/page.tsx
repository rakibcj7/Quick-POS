import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { Plus, Package } from 'lucide-react';
import AppShell from '@/components/AppShell';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number; archived: boolean };

function formatTaka(amount: number): string {
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT' }).format(amount);
}

export default async function ProductsPage() {
  const supabase = await createClient();

  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;

  const { data: shop } = await supabase
    .from('shops')
    .select('id')
    .eq('owner_id', userId)
    .maybeSingle();

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('shop_id', shop?.id)
    .eq('archived', false)
    .order('created_at', { ascending: false }) as { data: Product[] | null; error: any };

  return (
    <AppShell title="Products" subtitle="Manage your inventory">
      <div className="flex items-center justify-between gap-gutter-md">
        <input
          type="text"
          placeholder="Search products…"
          className="w-full max-w-md rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change"
        />
        <Link
          href="/products/new"
          className="hidden md:inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors duration-state-change shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> Add product
        </Link>
      </div>

      {!products?.length ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <Package size={48} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">No products yet. Add your first product.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {products.map((product: Product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}/edit`}
              className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between hover:border-outline transition-colors duration-state-change"
            >
              <div className="min-w-0">
                <h3 className="font-title text-title-md text-on-surface truncate">{product.name}</h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {product.category || 'General'} • {product.stock_qty} {product.unit}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-label text-label-lg text-on-surface tabular-nums">{formatTaka(Number(product.sell_price || 0))}</span>
                {Number(product.stock_qty || 0) <= 5 && (
                  <span className="block mt-1 text-label-sm font-label text-on-error-container bg-error-container px-gutter-sm py-gutter-xs rounded-full">Low stock</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Mobile floating add button */}
      <Link
        href="/products/new"
        className="md:hidden fixed bottom-20 right-gutter-lg z-30 w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg"
        aria-label="Add product"
      >
        <Plus className="w-6 h-6" aria-hidden="true" />
      </Link>
    </AppShell>
  );
}