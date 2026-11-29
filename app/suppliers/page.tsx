import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import SuppliersView from '@/components/SuppliersView';

export default function SuppliersPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Suppliers"
        titleKey="nav.suppliers"
        subtitle="Purchases & payments"
        subtitleKey="suppliers.purchasesPayments"
        back="/more"
      >
        <SuppliersView />
      </AppShell>
    </AuthGuard>
  );
}