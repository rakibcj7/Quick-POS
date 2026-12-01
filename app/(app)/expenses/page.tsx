import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import ExpensesView from '@/components/ExpensesView';

export default function ExpensesPage() {
  return (
    <AuthGuard>
      <AppShell
        title="Expenses"
        titleKey="nav.expenses"
        subtitle="Money out"
        subtitleKey="expenses.moneyOut"
        back="/more"
      >
        <ExpensesView />
      </AppShell>
    </AuthGuard>
  );
}