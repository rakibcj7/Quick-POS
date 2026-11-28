import AppShell from '@/components/AppShell';

export default function NewSalePage() {
  return (
    <AppShell title="New sale" subtitle="Ring up a customer" back="/sales">
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        New sale form coming soon.
      </div>
    </AppShell>
  );
}