import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import SaleReceiptView from '@/components/SaleReceiptView';

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <AppShell title={`Receipt #${id.slice(0, 4).toUpperCase()}`} subtitle="Receipt" back="/sales">
      <SaleReceiptView id={id} />
    </AppShell>
  );
}