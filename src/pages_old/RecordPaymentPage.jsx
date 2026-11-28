import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import { storage } from '../services/storage.js';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function RecordPaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getCustomer, updateCustomer } = useCustomers();
  const { addToast, refreshPendingCount } = useApp();
  const customer = getCustomer(id);
  const [amount, setAmount] = useState('');
  if (!customer) return <div className="p-4">Not found</div>;

  const submit = (e) => {
    e.preventDefault();
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    if (amt > Number(customer.balanceDue || 0)) {
      addToast('Payment cannot exceed the outstanding balance', 'error');
      return;
    }
    storage.add('payments', { customerId: id, amount: amt, note: '' });
    updateCustomer(id, { balanceDue: Math.max(0, (customer.balanceDue || 0) - amt) });
    refreshPendingCount();
    addToast('Payment recorded', 'success');
    navigate(`/customers/${id}`);
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <PageHeader title="Record Payment" />
      <Card>
        <div className="mb-2">Customer: {customer.name}</div>
        <div className="mb-2">Current due: ৳{customer.balanceDue || 0}</div>
        <form onSubmit={submit} className="space-y-3">
          <input type="number" min="0.01" max={customer.balanceDue || 0} step="any" required className="input-field" placeholder="Amount" value={amount} onChange={e=>setAmount(e.target.value)} />
          <button className="bg-red-600 text-white px-4 py-2 rounded w-full">Save</button>
        </form>
      </Card>
    </div>
  );
}
