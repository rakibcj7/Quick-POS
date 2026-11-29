import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import SaleReceiptView from '@/components/SaleReceiptView';

export default async function SaleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Only allow internal relative paths as a back target to avoid open redirects.
  const back = from && from.startsWith('/') && !from.startsWith('//') ? from : '/sales';

  return (
    <AppShell title={`Receipt #${id.slice(0, 4).toUpperCase()}`} subtitle="Receipt" back={back}>
      <SaleReceiptView id={id} back={back} />
    </AppShell>
  );
}