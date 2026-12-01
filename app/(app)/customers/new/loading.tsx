import PageSkeleton from '@/components/PageSkeleton';

export default function Loading() {
  return <PageSkeleton title="Add customer" subtitle="Customers" back="/customers" variant="form" />;
}