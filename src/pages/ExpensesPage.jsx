import React, { useState } from 'react';
import { useExpenses } from '../hooks/useExpenses';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';

export default function ExpensesPage() {
  const { expenses, loading, addExpense, getTotalExpenses } = useExpenses();
  const { addToast } = useApp();
  const [form, setForm] = useState({ amount: '', category: 'Other', note: '', expenseDate: '' });

  const submit = (e) => {
    e.preventDefault();
    if (!form.amount) return;
    addExpense({ ...form, expenseDate: form.expenseDate || new Date().toISOString() });
    setForm({ amount: '', category: 'Other', note: '', expenseDate: '' });
    addToast('Expense added', 'success');
  };

  return (
    <div className="p-4">
      <PageHeader title="Expenses" />
      <Card>
        <form onSubmit={submit} className="space-y-2 mb-4">
          <input type="number" className="w-full border p-2 rounded" placeholder="Amount" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} />
          <input className="w-full border p-2 rounded" placeholder="Category" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} />
          <input className="w-full border p-2 rounded" placeholder="Note" value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} />
          <input type="date" className="w-full border p-2 rounded" value={form.expenseDate} onChange={e=>setForm(f=>({...f,expenseDate:e.target.value}))} />
          <button className="bg-red-600 text-white px-4 py-2 rounded w-full">Add Expense</button>
        </form>
      </Card>
      <div className="text-sm font-semibold mb-2">Total: ৳{getTotalExpenses()}</div>
      {loading ? <p>Loading...</p> : expenses.length === 0 ? <EmptyState message="No expenses" /> : (
        <div className="space-y-2">
          {expenses.map(e => (
            <Card key={e.id}>
              <div className="flex justify-between">
                <div>
                  <div className="font-semibold">{e.category}</div>
                  <div className="text-sm text-gray-600">{e.note}</div>
                </div>
                <div className="font-semibold">৳{e.amount}</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
