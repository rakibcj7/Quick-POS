import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getCustomer, getCustomerTransactions } = useCustomers();
  const customer = getCustomer(id);
  const tx = getCustomerTransactions(id);
  if (!customer) return <div className="p-4">Not found</div>;
  return (
    <div className="p-4">
      <PageHeader title={customer.name} />
      <Card>
        <div>Phone: {customer.phone}</div>
        <div>Address: {customer.address}</div>
        <div className="font-semibold text-red-600">Due: ৳{customer.balanceDue || 0}</div>
        <button onClick={() => navigate(`/customers/${id}/payment`)} className="mt-2 bg-red-600 text-white px-3 py-1 rounded">Record Payment</button>
      </Card>
      <h3 className="font-semibold mt-4">Sales</h3>
      {tx.sales.map(s => <Card key={s.id}><div>৳{s.totalAmount} • {new Date(s.createdAt).toLocaleDateString()}</div></Card>)}
      <h3 className="font-semibold mt-4">Payments</h3>
      {tx.payments.map(p => <Card key={p.id}><div>৳{p.amount} • {new Date(p.createdAt).toLocaleDateString()}</div></Card>)}
    </div>
  );
}
