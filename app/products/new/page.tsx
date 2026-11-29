import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ProductForm from '@/components/ProductForm';

export default async function ProductFormPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const fromSale = from === 'sale';
  return (
    <AuthGuard>
      <AppShell title="Add product" subtitle={fromSale ? 'New sale' : 'New inventory item'} back={fromSale ? '/sales/new' : '/products'}>
        <div className="max-w-md w-full mx-auto">
          <ProductForm fromSale={fromSale} />
        </div>
      </AppShell>
    </AuthGuard>
  );
}