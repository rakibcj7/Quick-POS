import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import CustomersView from '@/components/CustomersView';

export default function CustomersPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Customers"
        titleKey="nav.customers"
        subtitle="More"
        subtitleKey="common.more"
        back="/more"
      >
        <CustomersView />
      </AppShell>
    </AuthGuard>
  );
}