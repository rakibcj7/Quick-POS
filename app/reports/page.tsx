import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';

export default function ReportsPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Reports"
        titleKey="nav.reports"
        subtitle="Sales and profit insights"
        subtitleKey="reports.subtitle"
      >
        <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          Reports coming soon.
        </div>
      </AppShell>
    </AuthGuard>
  );
}