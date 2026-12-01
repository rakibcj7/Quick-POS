import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import AddCustomerFormPage from '@/components/AddCustomerFormPage';

export default async function NewCustomerPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const fromSale = from === 'sale';
  return (
    <AuthGuard>
      <AppShell
        title="Add customer"
        titleKey="customers.add"
        subtitle={fromSale ? 'New sale' : 'Customers'}
        subtitleKey={fromSale ? 'nav.newSale' : 'nav.customers'}
        back={fromSale ? '/sales/new' : '/customers'}
      >
        <AddCustomerFormPage fromSale={fromSale} />
      </AppShell>
    </AuthGuard>
  );
}