import AppShell from '@/components/AppShell';

export default function ProductEditPage() {
  return (
    <AppShell title="Edit product" subtitle="Update inventory item" back="/products">
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        Edit product coming soon.
      </div>
    </AppShell>
  );
}