import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import NewSaleCart from '@/components/NewSaleCart';

export default function NewSalePage() {
  return (
    <AuthGuard>
      <AppShell title="New sale" subtitle="Ring up a customer" back="/sales" wide>
        <NewSaleCart />
      </AppShell>
    </AuthGuard>
  );
}