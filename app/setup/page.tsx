import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default function SetupPage() {
  return (
    <div className="page-container p-4">
      <PageHeader title="Setup" />
      <Card className="mt-4 text-center py-8">Setup wizard coming soon.</Card>
      <BottomNav />
    </div>
  );
}
