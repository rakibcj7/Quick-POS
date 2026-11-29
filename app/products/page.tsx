import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ProductsList from '@/components/ProductsList';

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams;
  const initialFilter = filter === 'low' ? 'Low stock' : 'All';
  return (
    <AuthGuard>
      <AppShell title="Products" subtitle="Inventory">
        <ProductsList initialFilter={initialFilter} />
      </AppShell>
    </AuthGuard>
  );
}