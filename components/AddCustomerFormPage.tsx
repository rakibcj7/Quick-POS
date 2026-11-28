'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import CustomerForm, { type Customer } from '@/components/CustomerForm';

export default function AddCustomerFormPage({ shopId }: { shopId: string }) {
  const router = useRouter();
  const onSaved = (_c: Customer) => {
    router.push('/customers');
    router.refresh();
  };

  return (
    <div className="max-w-md w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant">
        <Link href="/customers" className="hover:text-on-surface">Customers</Link>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
        <span className="text-on-surface">Add customer</span>
      </nav>

      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-xl">
        <CustomerForm shopId={shopId} onSaved={onSaved} onCancel={() => router.push('/customers')} />
      </section>
    </div>
  );
}