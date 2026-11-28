import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { Plus, Package } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import BottomNav from '@/components/BottomNav';

type Product = { id: string; name: string; category: string; stock_qty: number; unit: string; sell_price: number; archived: boolean };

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
    <div className="page-container p-4">
      <PageHeader
        title="Products"
        action={
          <Link href="/products/new" className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700">
            <Plus size={17} /> Add product
          </Link>
        }
      />

      <div className="mt-4">
        <input
          type="text"
          placeholder="Search products&#8230;"
          className="w-full max-w-md border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      <div className="mt-4 space-y-2">
        {!products?.length ? (
          <Card className="text-center py-8">
            <Package size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No products yet. Add your first product.</p>
          </Card>
        ) : (
          products.map((product: Product) => (
            <Card key={product.id} className="flex items-center justify-between p-3">
              <div>
                <Link href={`/products/${product.id}/edit`} className="block">
                  <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                  <p className="text-sm text-gray-500">{product.category || 'General'} • {product.stock_qty} {product.unit}</p>
                </Link>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold text-gray-900">৳{Number(product.sell_price || 0).toFixed(0)}</span>
                {Number(product.stock_qty || 0) <= 5 && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded mt-1 inline-block">Low stock</span>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}
