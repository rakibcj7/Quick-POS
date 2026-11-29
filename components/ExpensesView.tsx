'use client';

import { useMemo } from 'react';
import { Receipt } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';

type Expense = { id: string; category: string; amount: number; note: string; expense_date: string; created_at: string };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function fetchExpenses(shopId: string): Promise<Expense[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('expenses')
    .select('*')
    .eq('shop_id', shopId)
    .order('expense_date', { ascending: false });
  return (data as Expense[] | null) ?? [];
}

export default function ExpensesView() {
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const { data, loading, hydrated } = useCachedQuery<Expense[]>(`expenses:${shopId}`, () => fetchExpenses(shopId));
  const list = data ?? [];

  const { todayTotal, monthTotal, byDate } = useMemo(() => {
    const now = new Date();
    const tKey = dayKey(now);
    const mKey = now.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    let todayTotal = 0;
    let monthTotal = 0;
    const groups = new Map<string, Expense[]>();
    for (const e of list) {
      const d = new Date(e.expense_date || e.created_at);
      const dk = dayKey(d);
      const mk = d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      if (dk === tKey) todayTotal += Number(e.amount || 0);
      if (mk === mKey) monthTotal += Number(e.amount || 0);
      const arr = groups.get(dk) ?? [];
      arr.push(e);
      groups.set(dk, arr);
    }
    return { todayTotal, monthTotal, byDate: groups };
  }, [list]);

  if (shopLoading || !shopId || !hydrated || (loading && list.length === 0)) {
    return (
      <div className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
        Loading expenses…
      </div>
    );
  }

  return (
    <>
      <section className="grid grid-cols-2 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
          <p className="font-label text-label-md text-on-surface-variant">Today</p>
          <p className="font-headline text-headline-md text-primary tabular-nums">{money(todayTotal)}</p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
          <p className="font-label text-label-md text-on-surface-variant">This month</p>
          <p className="font-headline text-headline-md text-primary tabular-nums">{money(monthTotal)}</p>
        </div>
      </section>

      {list.length === 0 ? (
        <section className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          No expenses recorded yet.
        </section>
      ) : (
        <section className="flex flex-col gap-gutter-md" aria-label="Expense history">
          {[...byDate.entries()].map(([date, dayExpenses]) => (
            <section key={date} className="flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-variant uppercase tracking-wider">{date}</h2>
              <div className="flex flex-col gap-gutter-sm border-l border-outline-variant pl-gutter-md">
                {dayExpenses.map(e => (
                  <article key={e.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-body-sm px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-on-surface-variant">{e.category || 'Other'}</span>
                      <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{money(Number(e.amount || 0))}</span>
                    </div>
                    <p className="font-body text-body-md text-on-surface">{e.note}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </section>
      )}

      {list.length === 0 && (
        <p className="text-center text-on-surface-variant font-body text-body-sm flex items-center justify-center gap-gutter-xs">
          <Receipt className="w-4 h-4" aria-hidden="true" /> Add an expense to track shop costs.
        </p>
      )}
    </>
  );
}