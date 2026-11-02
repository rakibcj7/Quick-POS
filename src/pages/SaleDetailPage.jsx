import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSales } from '../hooks/useSales';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function SaleDetailPage() {
  const { id } = useParams();
  const { getSale } = useSales();
  const sale = getSale(id);
  if (!sale) return <div className="p-4">Not found</div>;
  return (
    <div className="p-4">
      <PageHeader title="Sale Detail" />
      <Card>
        <div>Customer: {sale.customerName}</div>
        <div>Total: ৳{sale.totalAmount}</div>
        <div>Paid: ৳{sale.amountPaid}</div>
        <div>Due: ৳{sale.dueAmount}</div>
        <div>Status: {sale.paymentStatus}</div>
        <div>Date: {new Date(sale.createdAt).toLocaleString()}</div>
      </Card>
      <h3 className="font-semibold mt-4">Items</h3>
      {(sale.items || []).map(it => (
        <Card key={it.id}><div>{it.productName} x {it.quantity} = ৳{it.totalPrice}</div></Card>
      ))}
    </div>
  );
}
