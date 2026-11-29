import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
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

  // Only allow internal relative paths as a back target to avoid open redirects.
  const back = from && from.startsWith('/') && !from.startsWith('//') ? from : '/sales';

  return (
    <AuthGuard>
      <AppShell
        title={`Receipt #${id.slice(0, 4).toUpperCase()}`}
        titleKey="sales.receipt"
        subtitle="Receipt"
        subtitleKey="sales.receipt"
        back={back}
      >
        <SaleReceiptView id={id} back={back} />
      </AppShell>
    </AuthGuard>
  );
}