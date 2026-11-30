'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Receipt, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useCachedQuery } from '@/hooks/useCachedList';
import { useShop } from '@/lib/shop';
import { newId, persist } from '@/lib/outbox';
import { useApp } from '@/components/AppProviders';
import { toast } from '@/lib/toast';

type Expense = { id: string; category: string; amount: number; note: string; expense_date: string; created_at: string };

function money(amount: number): string {
  return '৳ ' + amount.toLocaleString('en-IN');
}

function dayKey(d: Date): string {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function fetchExpenses(shopId: string): Promise<Expense[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('shop_id', shopId)
    .order('expense_date', { ascending: false });
  if (error) throw error;
  return (data as Expense[] | null) ?? [];
}

export default function ExpensesView() {
  const { t } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const shopId = shop?.id ?? '';
  const { data, loading, hydrated, setData } = useCachedQuery<Expense[]>(`expenses:${shopId}`, () => fetchExpenses(shopId));
  const list = data ?? [];
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [category, setCategory] = useState('Other');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const openForm = (expense?: Expense) => {
    setEditing(expense ?? null);
    setCategory(expense?.category || 'Other');
    setAmount(expense ? String(expense.amount) : '');
    setNote(expense?.note || '');
    setExpenseDate(expense?.expense_date ? expense.expense_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setError('');
    setFormOpen(true);
  };

  const saveExpense = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) { setError(t('expenses.amountRequired')); return; }
    setBusy(true);
    setError('');
    const supabase = createClient();
    const record: Expense = {
      id: editing?.id || newId(),
      shop_id: undefined as any,
      category: category.trim() || 'Other',
      amount: value,
      note: note.trim(),
      expense_date: new Date(`${expenseDate}T12:00:00`).toISOString(),
      created_at: editing?.created_at || new Date().toISOString(),
    } as Expense;
    (record as any).shop_id = shopId;
    try {
      await persist(editing ? 'expense.update' : 'expense.insert', editing ? { id: record.id, changes: { category: record.category, amount: record.amount, note: record.note, expense_date: record.expense_date } } : { expense: record }, async () => editing
        ? supabase.from('expenses').update({ category: record.category, amount: record.amount, note: record.note, expense_date: record.expense_date }).eq('id', record.id)
        : supabase.from('expenses').insert(record));
      setData(prev => {
        const base = prev ?? [];
        return editing ? base.map(e => e.id === record.id ? record : e) : [record, ...base];
      });
      toast(t('expenses.saved'));
      setFormOpen(false);
    } catch (e: any) {
      setError(e.message || t('expenses.couldNotSave'));
    } finally {
      setBusy(false);
    }
  };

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
        {t('expenses.loading')}
      </div>
    );
  }

  return (
    <>
      <div className="flex justify-end">
        <button type="button" onClick={() => openForm()} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md">
          <Plus className="w-4 h-4" aria-hidden="true" /> {t('expenses.add')}
        </button>
      </div>
      <section className="grid grid-cols-2 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
          <p className="font-label text-label-md text-on-surface-variant">{t('common.today')}</p>
          <p className="font-headline text-headline-md text-primary tabular-nums">{money(todayTotal)}</p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg">
          <p className="font-label text-label-md text-on-surface-variant">{t('common.thisMonth')}</p>
          <p className="font-headline text-headline-md text-primary tabular-nums">{money(monthTotal)}</p>
        </div>
      </section>

      {list.length === 0 ? (
        <section className="bg-surface border border-outline-variant rounded-lg text-center py-12 text-on-surface-variant">
          {t('expenses.noRecorded')}
        </section>
      ) : (
        <section className="flex flex-col gap-gutter-md" aria-label={t('expenses.history')}>
          {[...byDate.entries()].map(([date, dayExpenses]) => (
            <section key={date} className="flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-lg text-on-surface-variant uppercase tracking-wider">{date}</h2>
              <div className="flex flex-col gap-gutter-sm border-l border-outline-variant pl-gutter-md">
                {dayExpenses.map(e => (
                  <article key={e.id} className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-body-sm px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-on-surface-variant">{e.category && e.category !== 'Other' ? e.category : t('expenses.other')}</span>
                      <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{money(Number(e.amount || 0))}</span>
                    </div>
                    <p className="font-body text-body-md text-on-surface">{e.note}</p>
                    <div className="flex justify-end gap-gutter-xs">
                      <button type="button" onClick={() => openForm(e)} className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md border border-outline-variant text-on-surface-variant hover:border-outline" aria-label={`${t('expenses.editShort')} ${e.category}`}>
                        <Pencil className="w-4 h-4" aria-hidden="true" /> {t('expenses.editShort')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </section>
      )}

      {list.length === 0 && (
        <p className="text-center text-on-surface-variant font-body text-body-sm flex items-center justify-center gap-gutter-xs">
          <Receipt className="w-4 h-4" aria-hidden="true" /> {t('expenses.addTrack')}
        </p>
      )}

      {formOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg w-full max-w-md mx-auto">
            <div className="flex items-center justify-between mb-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">{editing ? t('expenses.edit') : t('expenses.add')}</h2>
              <button
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-full hover:bg-surface-container"
                aria-label={t('expenses.close')}
              >
                <X className="w-5 h-5 text-on-surface-variant" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={saveExpense} className="flex flex-col gap-gutter-md">
              <div>
                <label htmlFor="category" className="font-label text-label-sm text-on-surface-variant">{t('expenses.category')}</label>
                <input
                  id="category"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="mt-1 p-gutter-sm rounded-lg border border-outline-variant focus:ring-1 focus:ring-primary focus:outline-none w-full"
                  placeholder={t('expenses.categoryPlaceholder')}
                />
              </div>
              <div>
                <label htmlFor="amount" className="font-label text-label-sm text-on-surface-variant">{t('expenses.amount')}</label>
                <input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="mt-1 p-gutter-sm rounded-lg border border-outline-variant focus:ring-1 focus:ring-primary focus:outline-none w-full"
                  placeholder={t('expenses.amountPlaceholder')}
                />
              </div>
              <div>
                <label htmlFor="note" className="font-label text-label-sm text-on-surface-variant">{t('expenses.note')}</label>
                <textarea
                  id="note"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className="mt-1 p-gutter-sm rounded-lg border border-outline-variant focus:ring-1 focus:ring-primary focus:outline-none w-full"
                  placeholder={t('expenses.notePlaceholder')}
                  rows={3}
                />
              </div>
              <div>
                <label htmlFor="expenseDate" className="font-label text-label-sm text-on-surface-variant">{t('expenses.date')}</label>
                <input
                  id="expenseDate"
                  type="date"
                  value={expenseDate}
                  onChange={e => setExpenseDate(e.target.value)}
                  className="mt-1 p-gutter-sm rounded-lg border border-outline-variant focus:ring-1 focus:ring-primary focus:outline-none w-full"
                />
              </div>
              {error && (
                <p className="text-red-500 text-sm font-medium">{error}</p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="mt-4 bg-primary text-white rounded-lg px-gutter-md py-gutter-sm font-semibold flex items-center justify-center gap-gutter-xs disabled:opacity-50"
              >
                {busy ? t('common.saving') : (editing ? t('expenses.update') : t('expenses.save'))}
                {editing ? (
                  <Pencil className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Plus className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}