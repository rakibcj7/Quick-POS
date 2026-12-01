import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import SalesList from '@/components/SalesList';

export default function SalesPage() {
  return (
    <AuthGuard>
      <AppShell title="Sales" titleKey="nav.sales" subtitle="Transactions" subtitleKey="common.transactions">
        <SalesList />
      </AppShell>
    </AuthGuard>
  );
}