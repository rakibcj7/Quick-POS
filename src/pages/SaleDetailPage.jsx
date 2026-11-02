import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSales } from '../hooks/useSales';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import { formatTaka } from '../utils/format';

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
        <div>Total: {formatTaka(sale.totalAmount)}</div>
        <div>Paid: {formatTaka(sale.amountPaid)}</div>
        <div>Due: {formatTaka(sale.dueAmount)}</div>
        <div>Status: {sale.paymentStatus}</div>
        <div>Date: {new Date(sale.createdAt).toLocaleString()}</div>
        {sale.payments?.length > 0 && <div className="mt-2"><strong>Payment split</strong>{sale.payments.map((payment, index) => <div key={index}>{payment.method}: {formatTaka(payment.amount)}</div>)}</div>}
      </Card>
      <h3 className="font-semibold mt-4">Items</h3>
      {(sale.items || []).map(it => (
        <Card key={it.id}><div>{it.productName} × {it.quantity} {it.unit || 'pcs'} = {formatTaka(it.totalPrice)}</div></Card>
      ))}
    </div>
  );
}
