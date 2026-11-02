import React, { useState } from 'react';
import { useSync } from '../hooks/useSync';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';

export default function SettingsPage() {
  const { pendingCount, syncSettings, updateSyncSettings, shop, setShop } = useApp();
  const { uploadNow, isSyncing, isConnected } = useSync();
  const [name, setName] = useState(shop?.name || '');
  const [mode, setMode] = useState(syncSettings?.syncMode || 'manual');
  const [time, setTime] = useState(syncSettings?.scheduledTime || '23:00');

  const saveShop = () => { setShop({ ...shop, name }); };
  const saveSettings = () => { updateSyncSettings({ syncMode: mode, scheduledTime: time }); };

  return (
    <div className="p-4">
      <PageHeader title="Settings" />
      <Card>
        <h3 className="font-semibold mb-2">Shop</h3>
        <input className="w-full border p-2 rounded mb-2" value={name} onChange={e=>setName(e.target.value)} />
        <button onClick={saveShop} className="bg-red-600 text-white px-3 py-1 rounded">Save Shop</button>
      </Card>
      <Card className="mt-3">
        <h3 className="font-semibold mb-2">Sync</h3>
        <div>Pending: {pendingCount}</div>
        <div>Status: {isConnected === null ? 'Unknown' : isConnected ? 'Connected' : 'Offline'}</div>
        <button onClick={uploadNow} disabled={isSyncing} className="bg-red-600 text-white px-3 py-1 rounded mt-2">
          {isSyncing ? 'Syncing...' : 'Upload Now'}
        </button>
        <div className="mt-3">
          <label className="block">Mode</label>
          <select className="border p-2 rounded" value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="manual">Manual</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>
        <div className="mt-2">
          <label className="block">Time</label>
          <input type="time" className="border p-2 rounded" value={time} onChange={e=>setTime(e.target.value)} />
        </div>
        <button onClick={saveSettings} className="bg-gray-700 text-white px-3 py-1 rounded mt-2">Save Settings</button>
      </Card>
    </div>
  );
}
