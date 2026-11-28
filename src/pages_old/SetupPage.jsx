import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

const STEPS = [
  { key: 'welcome', title: 'Welcome to Quick POS', subtitle: 'Let\'s set up your shop in a few quick steps.' },
  { key: 'name', title: 'Business name', subtitle: 'This appears on receipts and the dashboard.' },
  { key: 'contact', title: 'Contact details', subtitle: 'Helps customers reach you.' },
  { key: 'review', title: 'Review & finish', subtitle: 'Confirm your shop details.' },
];

export default function SetupPage() {
  const { setShop, user } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const next = () => {
    if (step === 1 && !name.trim()) { setError('Business name is required.'); return; }
    setError('');
    setStep(s => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep(s => Math.max(s - 1, 0));

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Business name is required.'); setStep(1); return; }
    setShop({ name: name.trim(), phone: phone.trim(), address: address.trim() });
    navigate('/');
  };

  const current = STEPS[step];

  return (
    <div className="min-h-screen bg-white p-4 max-w-md mx-auto flex flex-col">
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
          <span>Step {step + 1} of {STEPS.length}</span>
          {user?.name && <span>Hi, {user.name}</span>}
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-red-600 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <PageHeader title={current.title} />
      <p className="text-sm text-gray-600 mb-4">{current.subtitle}</p>

      <Card>
        {step === 0 && (
          <div className="space-y-3">
            <p className="text-sm">Quick POS works offline. Your shop details are stored on this device and synced when online.</p>
            <ul className="text-sm list-disc pl-5 space-y-1 text-gray-700">
              <li>Set your business name and contact info</li>
              <li>Add products and customers</li>
              <li>Start selling and tracking payments</li>
            </ul>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <label className="block text-sm font-medium">Business name *</label>
            <input className="w-full border p-2 rounded" placeholder="e.g. Rakib Store" value={name} onChange={e => setName(e.target.value)} autoFocus />
            {error && <p className="text-red-600 text-sm">{error}</p>}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium">Phone number</label>
              <input className="w-full border p-2 rounded" placeholder="e.g. +880 1XXXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium">Address</label>
              <input className="w-full border p-2 rounded" placeholder="Shop address" value={address} onChange={e => setAddress(e.target.value)} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Name</span><span className="font-medium">{name || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Phone</span><span className="font-medium">{phone || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Address</span><span className="font-medium">{address || '—'}</span></div>
          </div>
        )}
      </Card>

      <div className="mt-4 flex gap-2">
        {step > 0 && <button type="button" onClick={back} className="px-4 py-2 rounded border">Back</button>}
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={next} className="bg-red-600 text-white px-4 py-2 rounded flex-1">Continue</button>
        ) : (
          <button type="button" onClick={submit} className="bg-red-600 text-white px-4 py-2 rounded flex-1">Finish setup</button>
        )}
      </div>
    </div>
  );
}
