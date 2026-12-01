import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ProductEditForm from '@/components/ProductEditForm';

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AuthGuard>
      <AppShell title="Edit product" titleKey="products.edit" subtitle="Inventory" subtitleKey="common.inventory" back="/products">
        <div className="max-w-md w-full mx-auto">
          <ProductEditForm id={id} />
        </div>
      </AppShell>
    </AuthGuard>
  );
}