import React from 'react';
import { useCustomers } from '../hooks/useCustomers';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';

export default function CustomersPage() {
  const { customers, loading } = useCustomers();
  return (
    <div className="p-4">
      <PageHeader title="Customers" action={<a href="/customers/new" className="bg-red-600 text-white px-3 py-1 rounded">+ Add</a>} />
      {loading ? <p>Loading...</p> : customers.length === 0 ? <EmptyState message="No customers" /> : (
        <div className="space-y-2">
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
