import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserRoundPlus, Users } from 'lucide-react';
import { useCustomers } from '../hooks/useCustomers';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import { formatTaka } from '../utils/format';

export default function CustomersPage() {
  const { customers, loading, addCustomer } = useCustomers();
  const { addToast } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const [show, setShow] = useState(false);
  const list = customers.filter(c => `${c.name} ${c.phone}`.toLowerCase().includes(query.toLowerCase()));
  const submit = e => { e.preventDefault(); if (!name.trim()) return; addCustomer({ name: name.trim(), phone: phone.trim() }); setName(''); setPhone(''); setShow(false); addToast('Customer added', 'success'); };
  return <div className="page-container">
    <PageHeader title="Customers" subtitle={`${customers.length} customer accounts`} action={<button onClick={() => setShow(s => !s)} className="btn-primary !py-2.5 !px-3 text-sm"><UserRoundPlus size={16} /> Add customer</button>} />
    <label className="search-box"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name or phone" /></label>
    {show && <Card className="mt-3"><form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="label">Customer name<input required autoFocus className="input-field mt-1" placeholder="e.g. Rahim Uddin" value={name} onChange={e => setName(e.target.value)} /></label><label className="label">Phone number<input className="input-field mt-1" inputMode="tel" placeholder="Optional" value={phone} onChange={e => setPhone(e.target.value)} /></label><button className="btn-primary sm:col-span-2">Save customer</button></form></Card>}
    {loading ? <div className="py-10 text-center text-gray-500">Loading customers…</div> : list.length === 0 ? <div className="mt-5"><EmptyState message={query ? 'No matching customers' : 'No customers yet'} /></div> : <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">{list.map(customer => <Link key={customer.id} to={`/customers/${customer.id}`} className="list-row"><span className="list-icon"><Users size={18} /></span><span className="flex-1 min-w-0"><strong className="block truncate">{customer.name}</strong><small>{customer.phone || 'No phone number'}</small></span><span className="text-right"><strong className={`block ${Number(customer.balanceDue) > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{formatTaka(customer.balanceDue)}</strong><small>{Number(customer.balanceDue) > 0 ? 'due' : 'settled'}</small></span></Link>)}</div>}
  </div>;
}
