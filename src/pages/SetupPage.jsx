import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function SetupPage() {
  const { setShop } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setShop({ name: name.trim(), phone, address });
    navigate('/');
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <PageHeader title="Setup Shop" />
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full border p-2 rounded" placeholder="Shop name" value={name} onChange={e=>setName(e.target.value)} />
          <input className="w-full border p-2 rounded" placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} />
          <input className="w-full border p-2 rounded" placeholder="Address" value={address} onChange={e=>setAddress(e.target.value)} />
          <button className="bg-red-600 text-white px-4 py-2 rounded w-full">Save</button>
        </form>
      </Card>
    </div>
  );
}
