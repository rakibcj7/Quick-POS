import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function ExpensesPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: expenses } = await supabase.from('expenses').select('*').eq('shop_id', shop?.id).order('expense_date', { ascending: false });
  return (
    <div className="page-container p-4">
      <PageHeader title="Expenses" />
      <div className="mt-4 space-y-2">
        {!expenses?.length ? <Card className="text-center py-8">No expenses yet.</Card> : expenses.map((e:any) => (
          <Card key={e.id} className="p-3 flex justify-between">
            <span>{e.category || 'Expense'}</span>
            <span className="font-bold">৳{Number(e.amount||0).toFixed(0)}</span>
          </Card>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
