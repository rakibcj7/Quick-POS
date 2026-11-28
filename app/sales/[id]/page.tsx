import { createClient } from '@/utils/supabase/server';
import AppShell from '@/components/AppShell';

export default async function SaleDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: sale } = await supabase.from('sales').select('*').eq('id', params.id).maybeSingle();
  return (
    <AppShell title="Sale detail" subtitle={sale?.customer_name || 'Walk-in Customer'} back="/sales">
      <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
        <pre className="text-xs overflow-auto text-on-surface-variant">{JSON.stringify(sale, null, 2)}</pre>
      </div>
    </AppShell>
  );
}