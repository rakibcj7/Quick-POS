import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import { ReceiptText } from 'lucide-react';
import AppShell from '@/components/AppShell';

type Expense = { id: string; category: string; amount: number; expense_date: string };

function formatTaka(amount: number): string {
  return new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT' }).format(amount);
}

export default async function ExpensesPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: expenses } = await supabase.from('expenses').select('*').eq('shop_id', shop?.id).order('expense_date', { ascending: false }) as { data: Expense[] | null; error: any };

  return (
    <AppShell title="Expenses" subtitle="Business spending">
      {!expenses?.length ? (
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12">
          <ReceiptText size={44} className="mx-auto text-outline mb-3" aria-hidden="true" />
          <p className="text-on-surface-variant">No expenses yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-sm">
          {expenses.map((e: Expense) => (
            <div key={e.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex items-center justify-between">
              <div className="min-w-0">
                <span className="font-title text-title-md text-on-surface truncate block">{e.category || 'Expense'}</span>
                <span className="font-body text-body-sm text-on-surface-variant">{new Date(e.expense_date).toLocaleDateString()}</span>
              </div>
              <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">{formatTaka(Number(e.amount || 0))}</span>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}