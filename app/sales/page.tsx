import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import SalesList from '@/components/SalesList';

export default function SalesPage() {
  return (
    <AuthGuard>
      <AppShell title="Sales" subtitle="Transactions">
        <SalesList />
      </AppShell>
    </AuthGuard>
  );
}