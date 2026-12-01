import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ReportsView from '@/components/ReportsView';

export default function ReportsPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Reports"
        titleKey="nav.reports"
        subtitle="Sales and profit insights"
        subtitleKey="reports.subtitle"
      >
        <ReportsView />
      </AppShell>
    </AuthGuard>
  );
}