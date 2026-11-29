import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import DashboardView from '@/components/DashboardView';

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AppShell title="Dashboard" subtitle="Overview" wide>
        <DashboardView />
      </AppShell>
    </AuthGuard>
  );
}