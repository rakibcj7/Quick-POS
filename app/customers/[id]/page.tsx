import { createClient } from '@/utils/supabase/server';
import AppShell from '@/components/AppShell';

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: customer } = await supabase.from('customers').select('*').eq('id', id).maybeSingle();
  return (
    <AppShell title={customer?.name || 'Customer'} subtitle="Account details" back="/customers">
      <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
        <pre className="text-xs overflow-auto text-on-surface-variant">{JSON.stringify(customer, null, 2)}</pre>
      </div>
    </AppShell>
  );
}