import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function SalesPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  const { data: shop } = await supabase.from('shops').select('id').eq('owner_id', userId).maybeSingle();
  const { data: sales } = await supabase.from('sales').select('*').eq('shop_id', shop?.id).order('created_at', { ascending: false });
  return (
    <div className="page-container p-4">
      <PageHeader title="Sales" />
      <div className="mt-4 space-y-2">
        {!sales?.length ? <Card className="text-center py-8">No sales yet.</Card> : sales.map((s:any) => (
          <Card key={s.id} className="p-3">
            <a href={`/sales/${s.id}`} className="block">
              <div className="flex justify-between"><span className="font-semibold">{s.customer_name || 'Walking Customer'}</span><span className="font-bold">৳{Number(s.total_amount||0).toFixed(0)}</span></div>
            </a>
          </Card>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
