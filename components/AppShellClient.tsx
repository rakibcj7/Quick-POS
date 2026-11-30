'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PanelLeft, ArrowLeft } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';
import SyncPill from '@/components/SyncPill';
import SyncStatus from '@/components/SyncStatus';
import DeviceGuard from '@/components/DeviceGuard';
import Breadcrumb from '@/components/Breadcrumb';
import { useApp } from '@/components/AppProviders';
import { createClient } from '@/utils/supabase/client';
import { useShop } from '@/lib/shop';
import { SaleGuardProvider } from '@/components/NewSaleCart';

type AppShellClientProps = {
  title: string;
  subtitle?: string;
  titleKey?: string;
  subtitleKey?: string;
  back?: string;
  wide?: boolean;
  children: ReactNode;
};

export default function AppShellClient({ title, subtitle, titleKey, subtitleKey, back, wide, children }: AppShellClientProps) {
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const { t } = useApp();
  const { shop, loading: shopLoading } = useShop();
  const resolvedTitle = titleKey ? t(titleKey) : title;
  const resolvedSubtitle = subtitleKey ? t(subtitleKey) : subtitle;

  useEffect(() => {
    if (shopLoading) return;
    if (shop) return;

    const supabase = createClient();
    void supabase.auth.getUser().then(async (result: any) => {
      const user = result?.data?.user;

      if (!user) {
        router.replace('/login');
        return;
      }
      const { data } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (!data) router.replace('/setup');
    });
  }, [shop, shopLoading, router]);

  return (
    <DeviceGuard>
    <div className="min-h-screen bg-background text-on-surface font-body antialiased md:flex">
      <Sidebar collapsed={collapsed} />

      <div className="flex-1 min-w-0">
        {/* Mobile header */}
        <header className="md:hidden sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-outline-variant px-gutter-lg py-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              {back && (
                <Link href={back} aria-label={t('device.goBack')} className="p-1 -ml-1 text-on-surface-variant hover:text-on-surface">
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              )}
              <div className="flex flex-col min-w-0">
                {resolvedSubtitle && <span className="font-body text-body-sm text-on-surface-variant truncate">{resolvedSubtitle}</span>}
                <h1 className="font-headline text-title-lg text-on-surface truncate">{resolvedTitle}</h1>
              </div>
            </div>
            <SyncPill />
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="hidden md:flex items-center justify-between gap-gutter-md px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setCollapsed(v => !v)}
              aria-label={collapsed ? t('device.expand') : t('device.collapse')}
              className="p-2 rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-state-change"
            >
              <PanelLeft className="w-5 h-5" />
            </button>
            {back && (
              <Link
                href={back}
                aria-label={t('device.goBack')}
                className="p-2 rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-state-change"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
            )}
            <div className="flex flex-col min-w-0">
              <Breadcrumb />
              <h1 className="font-headline text-headline-md text-on-surface truncate">{resolvedTitle}</h1>
            </div>
          </div>
          <SyncPill />
        </header>

        <main className={`px-gutter-lg md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-xl pb-24 md:pb-gutter-xl mx-auto w-full ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
          <SaleGuardProvider>
            {children}
          </SaleGuardProvider>
        </main>
      </div>

      {/* Mobile bottom nav only */}
      <div className="md:hidden">
        <BottomNav />
      </div>

      {/* Pending offline changes */}
      <SyncStatus />
    </div>
    </DeviceGuard>
  );
}