import React, { useState } from 'react';
import { useExpenses } from '../hooks/useExpenses';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import { formatTaka } from '../utils/format';

export default function ExpensesPage() {
  const { expenses, loading, addExpense, getTotalExpenses } = useExpenses();
  const { addToast } = useApp();
  const [form, setForm] = useState({ amount: '', category: 'Other', note: '', expenseDate: '' });
  const submit = event => { event.preventDefault(); if (!(Number(form.amount) > 0)) return; addExpense({ ...form, amount: Number(form.amount), expenseDate: form.expenseDate || new Date().toISOString() }); setForm({ amount: '', category: 'Other', note: '', expenseDate: '' }); addToast('Expense saved on this device', 'success'); };
  return <div className="page-container">
    <PageHeader title="Expenses" subtitle="Track the costs of running your shop" />
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-5 items-start"><Card><h2 className="font-bold">Add an expense</h2><form onSubmit={submit} className="space-y-3 mt-4"><label className="label">Amount<input type="number" min="0.01" step="any" required className="input-field mt-1" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></label><label className="label">Category<input className="input-field mt-1" placeholder="e.g. Transport, rent" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} /></label><label className="label">Note<input className="input-field mt-1" placeholder="Optional details" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} /></label><label className="label">Date<input type="date" className="input-field mt-1" value={form.expenseDate} onChange={e => setForm(f => ({ ...f, expenseDate: e.target.value }))} /></label><button className="btn-primary w-full">Save expense</button></form></Card>
      <section><div className="flex justify-between items-end mb-3"><div><h2 className="font-bold text-lg">Expense history</h2><p className="text-xs text-gray-500 mt-1">Total recorded: {formatTaka(getTotalExpenses())}</p></div></div>{loading ? <div className="py-10 text-center text-gray-500">Loading expenses…</div> : expenses.length === 0 ? <EmptyState message="No expenses recorded yet" /> : <div className="space-y-2">{expenses.map(expense => <div className="list-row" key={expense.id}><span className="list-icon list-icon-warn">↗</span><span className="flex-1 min-w-0"><strong className="block truncate">{expense.category || 'Other'}</strong><small>{expense.note || new Date(expense.expenseDate || expense.createdAt).toLocaleDateString()}</small></span><strong>{formatTaka(expense.amount)}</strong></div>)}</div>}</section>
    </div>
  </div>;
}
