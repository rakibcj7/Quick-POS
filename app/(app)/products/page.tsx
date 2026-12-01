import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ProductsList from '@/components/ProductsList';

export default function ProductsPage() {
  return (
    <AuthGuard>
      <AppShell title="Products" titleKey="nav.products" subtitle="Inventory" subtitleKey="common.inventory">
        <ProductsList />
      </AppShell>
    </AuthGuard>
  );
}