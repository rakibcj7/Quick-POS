import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import DashboardView from '@/components/DashboardView';

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Dashboard"
        titleKey="nav.dashboard"
        subtitle="Overview"
        subtitleKey="common.overview"
        wide
      >
        <DashboardView />
      </AppShell>
    </AuthGuard>
  );
}