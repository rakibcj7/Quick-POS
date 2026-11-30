import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import NewSaleCart, { SaleGuardProvider } from '@/components/NewSaleCart';

export default function NewSalePage() {
  return (
    <AuthGuard>
      <AppShell
        title="New sale"
        titleKey="nav.newSale"
        subtitle="Ring up a customer"
        subtitleKey="saleCart.searchCustomerButton"
        back="/sales"
        wide
      >
        <SaleGuardProvider>
          <NewSaleCart />
        </SaleGuardProvider>
      </AppShell>
    </AuthGuard>
  );
}