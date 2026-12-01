'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Pencil,
  Upload,
  Clock3,
  Sun,
  Globe,
  LogOut,
  X,
  Check,
  Download,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import AuthGuard from '@/components/AuthGuard';
import { useApp } from '@/components/AppProviders';
import { createClient } from '@/utils/supabase/client';
import { flush, pendingCount, persist } from '@/lib/outbox';
import { useConnectivity } from '@/lib/connectivity';
import { downloadCoreData, isOfflineReady } from '@/lib/offlineDownload';
import { signOutCompletely } from '@/lib/signOut';
import LegalLinks from '@/components/LegalLinks';

type Popup = 'profile' | 'upload' | 'schedule' | 'theme' | 'language' | null;

const POPUP_TITLE_KEYS: Record<Exclude<Popup, null>, string> = {
  profile: 'settings.editProfile',
  upload: 'settings.manualUpload',
  schedule: 'settings.schedule',
  theme: 'settings.selectTheme',
  language: 'settings.selectLanguage',
};

function initials(name: string): string {
  return (name || 'Shop')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();
  const { theme, setTheme, lang, setLang, t } = useApp();
  const { online, pending } = useConnectivity();

  const [shop, setShop] = useState<any>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState('');
  const [schedule, setSchedule] = useState('Daily');
  const [lastSync, setLastSync] = useState(t('settings.upToDate'));
  const [popup, setPopup] = useState<Popup>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [offlineReady, setOfflineReady] = useState(false);
  const [offlineDownloading, setOfflineDownloading] = useState(false);
  const [offlineProgress, setOfflineProgress] = useState({ completed: 0, total: 5 });
  const [offlineMessage, setOfflineMessage] = useState('');

  const language = lang === 'bn' ? t('settings.bengali') : t('settings.english');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/login'); return; }
      const user = session.user;

      const { data: shopData } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (shopData && active) {
        setShop(shopData);
        setName(shopData.name || '');
        setPhone(shopData.phone || '');
        setAddress(shopData.address || '');
      }

      const savedPhoto = localStorage.getItem('qpos_shop_photo');
      if (savedPhoto && active) setPhoto(savedPhoto);
      const s = localStorage.getItem('qpos_schedule');
      if (s && active) setSchedule(s);
      const pending = pendingCount();
      if (active) setLastSync(pending > 0 ? `${pending} pending` : 'Up to date');
    };
    load();
    return () => { active = false; };
  }, [supabase, router]);

  useEffect(() => {
    setOfflineReady(isOfflineReady());
  }, []);

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setPhoto(url);
      localStorage.setItem('qpos_shop_photo', url);
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setBusy(true);
    setError('');
    try {
      const changes = { name: name.trim(), phone: phone.trim(), address: address.trim(), updated_at: new Date().toISOString() };
      await persist('shop.update', { id: shop.id, changes }, () =>
        supabase.from('shops').update(changes).eq('id', shop.id),
      );
      setShop({ ...shop, name: name.trim(), phone: phone.trim(), address: address.trim() });
      setPopup(null);
      router.refresh();
    } catch (e: any) {
      setError(e.message || t('settings.couldNotSave'));
    } finally {
      setBusy(false);
    }
  };

  const pickOption = (type: 'theme' | 'language' | 'schedule', value: string) => {
    if (type === 'theme') setTheme(value as any);
    if (type === 'language') setLang(value === 'বাংলা' ? 'bn' : 'en');
    if (type === 'schedule') { setSchedule(value); localStorage.setItem('qpos_schedule', value); }
    setPopup(null);
  };

  const runUpload = async () => {
    setBusy(true);
    const res = await flush();
    setBusy(false);
    setLastSync(res.failed > 0 ? `${pendingCount()} ${t('settings.stillPending')}` : t('settings.justNow'));
    setPopup(null);
  };

  const signOut = async () => {
    await signOutCompletely(supabase);
    router.replace('/login');
    router.refresh();
  };

  const downloadOfflineApp = async () => {
    if (!navigator.onLine) {
      setOfflineMessage(t('settings.reconnectDownload'));
      return;
    }
    setOfflineDownloading(true);
    setOfflineMessage(t('settings.downloading'));
    setOfflineProgress({ completed: 0, total: 5 });
    try {
      await downloadCoreData((completed, total) => setOfflineProgress({ completed, total }));
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await new Promise<void>((resolve) => {
          const handler = (event: MessageEvent) => {
            if (event.data?.type === 'OFFLINE_DOWNLOAD_PROGRESS') {
              setOfflineProgress({ completed: event.data.completed, total: event.data.total });
            }
            if (event.data?.type === 'OFFLINE_DOWNLOAD_COMPLETE') {
              navigator.serviceWorker.removeEventListener('message', handler);
              resolve();
            }
          };
          navigator.serviceWorker.addEventListener('message', handler);
          registration.active?.postMessage({ type: 'CACHE_OFFLINE_APP' });
        });
      }
      setOfflineReady(true);
      setOfflineMessage(t('settings.downloadComplete'));
    } catch (e: any) {
      setOfflineMessage(e.message || t('settings.couldNotSave'));
    } finally {
      setOfflineDownloading(false);
    }
  };

  return (
    <AuthGuard>
      <AppShell title="Settings" titleKey="nav.settings" subtitle="More" subtitleKey="common.more" back="/more">
        <div className="max-w-2xl w-full mx-auto flex flex-col gap-gutter-lg">
          {/* Hero shop profile */}
          <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md" aria-label="Shop profile">
            <div className="flex items-center gap-gutter-md">
              <label className="relative w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline text-title-lg cursor-pointer shrink-0 overflow-hidden">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="Shop" className="w-full h-full object-cover" />
                ) : (
                  <span>{initials(name)}</span>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-outline-variant flex items-center justify-center text-on-surface">
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" aria-label={t('settings.editPhotoDetails')} />
              </label>
              <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
                <h2 className="font-headline text-title-lg text-on-surface truncate">{name || t('more.myShop')}</h2>
                <p className="font-body text-body-sm text-on-surface-variant truncate">
                  {[address, phone].filter(Boolean).join(' · ') || t('settings.addDetails')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPopup('profile')}
              className="w-full inline-flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-md rounded-md border border-outline-variant bg-surface-container-low text-on-surface hover:border-outline font-label text-label-md transition-colors duration-state-change"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>{t('settings.editPhotoDetails')}</span>
            </button>
          </section>

          {/* Data & Backup */}
          <section className="flex flex-col gap-gutter-xs" aria-label="Data and sync">
            <h3 className="font-label text-label-md text-on-surface-variant px-gutter-xs">{t('settings.dataBackup')}</h3>
            <div className="bg-surface border border-outline-variant rounded-xl divide-y divide-outline-variant">
              <button type="button" onClick={() => setPopup('upload')} className="w-full text-left flex items-center justify-between gap-gutter-md p-gutter-lg hover:bg-surface-container-low rounded-t-xl transition-colors duration-state-change">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-title text-title-md text-on-surface">{t('settings.manualUpload')}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">{t('settings.lastBackup')}: {lastSync}</span>
                </div>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-primary text-on-primary font-label text-label-md shrink-0">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{t('settings.upload')}</span>
                </span>
              </button>

              <button type="button" onClick={() => setPopup('schedule')} className="w-full text-left flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md hover:bg-surface-container-low rounded-b-xl transition-colors duration-state-change">
                <div className="flex items-center gap-gutter-md">
                  <Clock3 className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-md text-on-surface">{t('settings.autoUpdate')}</span>
                </div>
                <div className="flex items-center gap-gutter-xs shrink-0">
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">{schedule}</span>
                </div>
              </button>
            </div>
          </section>

          {/* Preferences */}
          <section className="flex flex-col gap-gutter-xs" aria-label="Appearance and language">
            <h3 className="font-label text-label-md text-on-surface-variant px-gutter-xs">{t('settings.preferences')}</h3>
            <div className="bg-surface border border-outline-variant rounded-xl divide-y divide-outline-variant">
              <button type="button" onClick={() => setPopup('theme')} className="w-full text-left flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md hover:bg-surface-container-low rounded-t-xl transition-colors duration-state-change">
                <div className="flex items-center gap-gutter-md">
                  <Sun className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-md text-on-surface">{t('settings.theme')}</span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant">{theme}</span>
              </button>

              <button type="button" onClick={() => setPopup('language')} className="w-full text-left flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md hover:bg-surface-container-low rounded-b-xl transition-colors duration-state-change">
                <div className="flex items-center gap-gutter-md">
                  <Globe className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-md text-on-surface">{t('settings.language')}</span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant">{language}</span>
              </button>
            </div>
          </section>

          {/* Offline Access */}
          <section className="flex flex-col gap-gutter-xs" aria-label="Offline access">
            <h3 className="font-label text-label-md text-on-surface-variant px-gutter-xs">{t('settings.offlineAccess')}</h3>
            <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${offlineReady ? 'bg-accent-container text-on-accent-container' : 'bg-surface-container text-on-surface-variant'}`}>
                    {online ? <Wifi className="w-5 h-5" aria-hidden="true" /> : <WifiOff className="w-5 h-5" aria-hidden="true" />}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-md text-on-surface">
                      {offlineReady ? t('settings.offlineReady') : t('settings.downloadOffline')}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {offlineMessage || (online ? t('settings.cachesDescription') : t('settings.offlineRefresh'))}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={downloadOfflineApp}
                  disabled={!online || offlineDownloading}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {offlineDownloading ? <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Download className="w-4 h-4" aria-hidden="true" />}
                  <span>{offlineDownloading ? `${offlineProgress.completed}/${offlineProgress.total}` : offlineReady ? t('settings.refresh') : t('settings.download')}</span>
                </button>
              </div>
              {offlineDownloading && (
                <div className="h-2 rounded-full bg-surface-container overflow-hidden" aria-label="Offline download progress">
                  <div className="h-full bg-accent transition-all duration-state-change" style={{ width: `${Math.round((offlineProgress.completed / Math.max(offlineProgress.total, 1)) * 100)}%` }} />
                </div>
              )}
            </div>
          </section>

          {/* Sign out */}
          <button type="button" onClick={signOut} className="flex items-center justify-center gap-gutter-sm py-gutter-md text-error hover:text-primary-hover transition-colors duration-state-change">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">{t('settings.signOut')}</span>
          </button>
          <LegalLinks className="pb-gutter-xs" />
        </div>

        {/* Popup */}
        {popup && (
          <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-lg">
            <div role="dialog" aria-modal="true" aria-labelledby="popup-title" className="w-full max-w-md bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
                <h3 id="popup-title" className="font-headline text-title-md text-on-surface">{t(POPUP_TITLE_KEYS[popup])}</h3>
                <button type="button" onClick={() => setPopup(null)} aria-label={t('settings.closePopup')} className="text-on-surface-variant hover:text-on-surface p-gutter-xs">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {popup === 'profile' && (
                <form onSubmit={saveProfile} className="flex flex-col gap-gutter-md">
                  {error && <div role="alert" className="p-gutter-md rounded-md bg-error-container border border-error/20 text-on-error-container text-body-sm">{error}</div>}
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">{t('settings.shopName')}</span>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">{t('common.address')}</span>
                    <input type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">{t('common.phone')}</span>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm text-body-md text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
                  </label>
                  <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                    <button type="button" onClick={() => setPopup(null)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
                    <button type="submit" disabled={busy || !online} className="inline-flex items-center justify-center gap-gutter-xs py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50 disabled:cursor-not-allowed">
                      <Check className="w-4 h-4" aria-hidden="true" /> {busy ? t('common.saving') : t('common.save')}
                    </button>
                  </div>
                </form>
              )}

              {popup === 'upload' && (
                <div className="flex flex-col gap-gutter-md">
                  <p className="font-body text-body-md text-on-surface-variant">{t('settings.uploadDescription')}</p>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button type="button" onClick={() => setPopup(null)} className="py-gutter-md rounded-md border border-outline-variant bg-surface text-on-surface font-label text-label-lg">{t('common.cancel')}</button>
                    <button type="button" onClick={runUpload} disabled={!online || busy} className="py-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-50 disabled:cursor-not-allowed">{t('sync.uploadNow')}</button>
                  </div>
                </div>
              )}

              {popup === 'schedule' && (
                <div className="flex flex-col gap-gutter-sm">
                  {['Manual', 'Daily', 'Weekly'].map(opt => (
                    <button key={opt} type="button" onClick={() => pickOption('schedule', opt)} className={`w-full text-left px-gutter-md py-gutter-md rounded-lg font-title text-title-md ${schedule === opt ? 'bg-accent-container text-on-accent-container' : 'border border-outline-variant hover:border-outline text-on-surface'}`}>
                      {opt === 'Daily' ? t('settings.dailyTime') : opt === 'Weekly' ? t('settings.weeklyFriday') : t('settings.manualOnly')}
                    </button>
                  ))}
                </div>
              )}

              {popup === 'theme' && (
                <div className="flex flex-col gap-gutter-sm">
                  {['Light', 'Dark', 'System'].map(opt => (
                    <button key={opt} type="button" onClick={() => pickOption('theme', opt)} className={`w-full text-left px-gutter-md py-gutter-md rounded-lg font-title text-title-md ${theme === opt ? 'bg-accent-container text-on-accent-container' : 'border border-outline-variant hover:border-outline text-on-surface'}`}>
                      {opt === 'System' ? t('settings.systemDefault') : opt === 'Light' ? t('settings.light') : t('settings.dark')}
                    </button>
                  ))}
                </div>
              )}

              {popup === 'language' && (
                <div className="flex flex-col gap-gutter-sm">
                  {['English', 'বাংলা'].map(opt => (
                    <button key={opt} type="button" onClick={() => pickOption('language', opt)} className={`w-full text-left px-gutter-md py-gutter-md rounded-lg font-title text-title-md ${language === opt ? 'bg-accent-container text-on-accent-container' : 'border border-outline-variant hover:border-outline text-on-surface'}`}>
                      {opt === 'বাংলা' ? 'বাংলা (Bengali)' : opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
