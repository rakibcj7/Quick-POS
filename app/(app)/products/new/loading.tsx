import PageSkeleton from '@/components/PageSkeleton';

export default function Loading() {
  return <PageSkeleton title="Add product" subtitle="New inventory item" back="/products" variant="form" />;
}