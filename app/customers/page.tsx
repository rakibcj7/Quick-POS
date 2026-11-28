import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { Users } from 'lucide-react';
import AppShell from '@/components/AppShell';

type Customer = { id: string; name: string; phone: string; balance_due: number };

function formatTaka(amount: number): string {
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT' }).format(amount);
}

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: customers } = await supabase.from('customers').select('*').eq('shop_id', shop?.id).order('name') as { data: Customer[] | null; error: any };

  return (
    <AppShell title="Customers" subtitle="Accounts and dues">
      {!customers?.length ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <Users size={44} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">No customers yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {customers.map((c: Customer) => (
            <Link
              key={c.id}
              href={`/customers/${c.id}`}
              className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between hover:border-outline transition-colors duration-state-change"
            >
              <div className="min-w-0">
                <span className="font-title text-title-md text-on-surface truncate block">{c.name}</span>
                <span className="font-body text-body-sm text-on-surface-variant">{c.phone || 'No phone'}</span>
              </div>
              <span className={`font-label text-label-lg tabular-nums shrink-0 ${Number(c.balance_due) > 0 ? 'text-warning' : 'text-on-accent-container'}`}>
                {formatTaka(Number(c.balance_due || 0))}
              </span>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}