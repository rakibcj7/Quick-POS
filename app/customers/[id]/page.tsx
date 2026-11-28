import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: customer } = await supabase.from('customers').select('*').eq('id', params.id).maybeSingle();
  return (
    <div className="page-container p-4">
      <PageHeader title={customer?.name || 'Customer'} />
      <Card className="mt-4"><pre className="text-xs overflow-auto">{JSON.stringify(customer, null, 2)}</pre></Card>
      <BottomNav />
    </div>
  );
}
