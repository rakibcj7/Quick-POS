import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import SuppliersView from '@/components/SuppliersView';

export default function SuppliersPage() {
  return (
    <AuthGuard>
      <AppShell title="Suppliers" subtitle="Purchases & payments" back="/more">
        <SuppliersView />
      </AppShell>
    </AuthGuard>
  );
}