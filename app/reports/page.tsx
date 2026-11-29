import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';

export default function ReportsPage() {
  return (
    <AuthGuard>
      <AppShell title="Reports" subtitle="Sales and profit insights">
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          Reports coming soon.
        </div>
      </AppShell>
    </AuthGuard>
  );
}