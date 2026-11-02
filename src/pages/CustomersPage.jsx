import React, { useState } from 'react';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';

export default function CustomersPage() {
  const { customers, loading, addCustomer } = useCustomers();
  const { addToast } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [show, setShow] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addCustomer({ name, phone });
    setName(''); setPhone(''); setShow(false);
    addToast('Customer added', 'success');
  };

  return (
    <div className="p-4">
      <PageHeader title="Customers" action={<button onClick={() => setShow(s=>!s)} className="bg-red-600 text-white px-3 py-1 rounded">+ Add</button>} />
      {show && (
        <Card>
          <form onSubmit={submit} className="space-y-2">
            <input className="w-full border p-2 rounded" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
            <input className="w-full border p-2 rounded" placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} />
            <button className="bg-red-600 text-white px-4 py-2 rounded w-full">Save</button>
          </form>
        </Card>
      )}
      {loading ? <p>Loading...</p> : customers.length === 0 ? <EmptyState message="No customers" /> : (
        <div className="space-y-2 mt-3">
          {customers.map(c => (
            <Card key={c.id}>
              <a href={`/customers/${c.id}`} className="flex justify-between">
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-sm text-gray-600">{c.phone}</div>
                </div>
                <div className="text-red-600 font-semibold">৳{c.balanceDue || 0}</div>
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
