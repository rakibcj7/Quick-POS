import { createClient } from '@/utils/supabase/server';
import BottomNav from '@/components/BottomNav';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';

export default async function NewSalePage() {
  return (
    <div className="page-container p-4">
      <PageHeader title="New sale" />
      <Card className="mt-4 text-center py-8">New sale form coming soon.</Card>
      <BottomNav />
    </div>
  );
}
