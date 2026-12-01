'use client';

import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import SupplierForm, { type Supplier } from '@/components/SupplierForm';
import { useShop } from '@/lib/shop';

function NewSupplierContent() {
  const router = useRouter();
  const { shop, loading } = useShop();
  const shopId = shop?.id ?? '';

  const onSaved = (_s: Supplier) => {
    router.push('/suppliers');
    router.refresh();
  };

  if (loading || !shopId) {
    return <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">Loading…</div>;
  }

  return (
    <div className="max-w-md w-full mx-auto">
      <SupplierForm shopId={shopId} onSaved={onSaved} onCancel={() => router.push('/suppliers')} />
    </div>
  );
}

export default function NewSupplierPage() {
  return (
    <AuthGuard>
      <AppShell title="Add supplier" titleKey="suppliers.add" subtitle="Purchases & payments" subtitleKey="suppliers.purchasesPayments" back="/suppliers">
        <NewSupplierContent />
      </AppShell>
    </AuthGuard>
  );
}