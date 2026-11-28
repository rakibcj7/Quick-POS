import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default function ReportsPage() {
  return (
    <div className="page-container p-4">
      <PageHeader title="Reports" />
      <Card className="mt-4 text-center py-8">Reports coming soon.</Card>
      <BottomNav />
    </div>
  );
}
