import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { Receipt } from 'lucide-react';
import AppShell from '@/components/AppShell';

type Sale = { id: string; customer_name: string; total_amount: number; item_count: number; payment_status: string; created_at: string };

function formatTaka(amount: number): string {
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT' }).format(amount);
}

export default async function SalesPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: sales } = await supabase.from('sales').select('*').eq('shop_id', shop?.id).order('created_at', { ascending: false }) as { data: Sale[] | null; error: any };

  return (
    <AppShell title="Sales" subtitle="Transaction history">
      {!sales?.length ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <Receipt size={44} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">No sales yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-sm">
          {sales.map((s: Sale) => {
            const paid = s.payment_status === 'paid';
            return (
              <Link
                key={s.id}
                href={`/sales/${s.id}`}
                className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
              >
                <div className="min-w-0">
                  <span className="font-title text-title-md text-on-surface truncate block">{s.customer_name || 'Walk-in Customer'}</span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {s.item_count || 0} items · {new Date(s.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-gutter-md shrink-0">
                  <span className="font-title text-title-md text-on-surface tabular-nums">{formatTaka(Number(s.total_amount || 0))}</span>
                  <span className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${paid ? 'bg-accent-container text-on-accent-container' : 'bg-warning-container text-on-warning-container'}`}>
                    {paid ? 'Paid' : 'Due'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}