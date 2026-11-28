import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: customers } = await supabase.from('customers').select('*').eq('shop_id', shop?.id).order('name');
  return (
    <div className="page-container p-4">
      <PageHeader title="Customers" />
      <div className="mt-4 space-y-2">
        {!customers?.length ? <Card className="text-center py-8">No customers yet.</Card> : customers.map((c:any) => (
          <Card key={c.id} className="p-3">
            <a href={`/customers/${c.id}`} className="block flex justify-between">
              <span className="font-semibold">{c.name}</span>
              <span className="text-amber-700 font-bold">৳{Number(c.balance_due||0).toFixed(0)}</span>
            </a>
          </Card>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
