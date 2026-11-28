import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function SaleDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: sale } = await supabase.from('sales').select('*').eq('id', params.id).maybeSingle();
  return (
    <div className="page-container p-4">
      <PageHeader title="Sale detail" />
      <Card className="mt-4"><pre className="text-xs overflow-auto">{JSON.stringify(sale, null, 2)}</pre></Card>
      <BottomNav />
    </div>
  );
}
