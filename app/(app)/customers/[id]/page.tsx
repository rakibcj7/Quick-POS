import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import CustomerDetailView from '@/components/CustomerDetailView';

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AuthGuard>
      <AppShell
        title="Customer"
        titleKey="customers.detail"
        subtitle="Account details"
        subtitleKey="customers.accountDetails"
        back="/customers"
      >
        <CustomerDetailView id={id} />
      </AppShell>
    </AuthGuard>
  );
}