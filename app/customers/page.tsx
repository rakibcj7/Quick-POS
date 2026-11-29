import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import CustomersView from '@/components/CustomersView';

export default function CustomersPage() {
  return (
    <AuthGuard>
      <AppShell title="Customers" subtitle="More" back="/more">
        <CustomersView />
      </AppShell>
    </AuthGuard>
  );
}