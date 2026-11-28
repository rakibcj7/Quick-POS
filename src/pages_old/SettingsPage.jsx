import React, { useState } from 'react';
import { CheckCircle2, Clock3, CloudUpload, CloudDownload, Database, Wifi, WifiOff, LogOut, User } from 'lucide-react';
import { useSync } from '../hooks/useSync';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import { timeAgo } from '../utils/format';

export default function SettingsPage() {
  const { pendingCount, syncSettings, updateSyncSettings, shop, setShop, lastSyncAt, addToast } = useApp();
  const { uploadNow, pullNow, isSyncing, isConnected } = useSync();
  const { user, signOut } = useAuth();
  const [name, setName] = useState(shop?.name || '');
  const [mode, setMode] = useState(syncSettings?.syncMode || 'manual');
  const [time, setTime] = useState(syncSettings?.scheduledTime || '23:00');
  const [reminders, setReminders] = useState(syncSettings?.reminderEnabled !== false);

  const saveShop = () => { setShop({ ...shop, name: name.trim() }); addToast('Shop name saved', 'success'); };
  const saveSettings = () => { updateSyncSettings({ syncMode: mode, scheduledTime: time, reminderEnabled: reminders }); addToast('Backup settings saved', 'success'); };

  return (
    <div className="page-container max-w-3xl">
      <PageHeader title="Settings" subtitle="Manage your shop and data backup" />
      <div className="grid gap-4">
        <Card>
          <h2 className="font-bold text-base">Shop profile</h2>
          <p className="text-sm text-gray-500 mt-1">Shown across your Quick POS workspace.</p>
          <label className="label mt-4">Shop name<input className="input-field mt-1" value={name} onChange={e => setName(e.target.value)} placeholder="Your shop name" /></label>
          <button onClick={saveShop} className="btn-secondary mt-3 !py-2.5">Save shop profile</button>
        </Card>
        <Card>
          <h2 className="font-bold text-base">Account</h2>
          <p className="text-sm text-gray-500 mt-1">Signed in as {user?.email}</p>
          <button onClick={signOut} className="btn-secondary mt-3 !py-2.5 flex items-center gap-2"><LogOut size={16} />Sign out</button>
        </Card>
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-base flex items-center gap-2"><CloudUpload size={19} className="text-primary-600" />Data backup</h2>
              <p className="text-sm text-gray-500 mt-1">Your sales and records are saved on this device first.</p>
            </div>
            <span className={`status-chip ${pendingCount ? 'warning' : 'success'}`}>{pendingCount ? `${pendingCount} pending` : 'Up to date'}</span>
          </div>
          {pendingCount > 0 && (
            <div className="backup-callout mt-4">
              <span className="pending-dot" />
              <div>
                <strong>{pendingCount} {pendingCount === 1 ? 'record' : 'records'} have not been backed up</strong>
                <p>Tap upload to sync to Supabase.</p>
              </div>
            </div>
          )}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="info-tile">
              <span>Connection</span>
              <strong className="flex items-center gap-2">
                {isConnected ? <Wifi size={16} className="text-emerald-600" /> : isConnected === false ? <WifiOff size={16} className="text-red-500" /> : <Database size={16} className="text-gray-400" />}
                {isConnected === null ? 'Checking…' : isConnected ? 'Supabase available' : 'Offline'}
              </strong>
            </div>
            <div className="info-tile">
              <span>Last backup</span>
              <strong className="flex items-center gap-2"><Clock3 size={16} className="text-gray-400" />{lastSyncAt ? timeAgo(lastSyncAt) : 'Never backed up'}</strong>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={uploadNow} disabled={isSyncing || pendingCount === 0} className="btn-primary sm:w-auto">
              <CloudUpload size={17} />{isSyncing ? 'Uploading…' : pendingCount ? `Upload ${pendingCount} pending` : <><CheckCircle2 size={17} />All backed up</>}
            </button>
            <button onClick={pullNow} disabled={isSyncing} className="btn-secondary sm:w-auto">
              <CloudDownload size={17} />{isSyncing ? 'Syncing…' : 'Pull from cloud'}
            </button>
          </div>
        </Card>
        <Card>
          <h2 className="font-bold text-base">Automatic backup</h2>
          <p className="text-sm text-gray-500 mt-1">Scheduled upload runs while Quick POS is open on this device.</p>
          <label className="label mt-4">Backup mode<select className="input-field mt-1" value={mode} onChange={e => setMode(e.target.value)}>
            <option value="manual">Manual only</option>
            <option value="scheduled">Schedule daily backup</option>
          </select></label>
          {mode === 'scheduled' && <label className="label mt-3">Daily upload time<input type="time" className="input-field mt-1 max-w-xs" value={time} onChange={e => setTime(e.target.value)} /></label>}
          <label className="reminder-toggle mt-4"><span><strong>Backup reminders</strong><small>Show a reminder when data is waiting to upload</small></span><input type="checkbox" checked={reminders} onChange={e => setReminders(e.target.checked)} /></label>
          <button onClick={saveSettings} className="btn-secondary mt-4 !py-2.5">Save backup settings</button>
        </Card>
        <div className="text-xs text-gray-500 flex items-start gap-2 px-1">
          <Database size={15} className="mt-0.5 flex-none" />
          <p>Data syncs to Supabase (PostgreSQL). Credentials are kept out of browser storage.</p>
        </div>
      </div>
    </div>
  );
}