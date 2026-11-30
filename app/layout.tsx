import type { Metadata, Viewport } from 'next';
import './globals.css';
import AppProviders from '@/components/AppProviders';
import LoadingScreen from '@/components/LoadingScreen';
import OfflineWarningDialog from '@/components/OfflineWarningDialog';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import Toaster from '@/components/Toaster';

export const metadata: Metadata = {
  title: 'Quick POS',
  description: 'Offline-first POS for small shops',
  manifest: '/manifest.json',
  applicationName: 'Quick POS',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Quick POS',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#dc2626',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-background text-on-surface">
        <div className="qpos-app min-h-screen flex flex-col">
          <AppProviders>
            {children}
            <OfflineWarningDialog />
            <Toaster />
          </AppProviders>
        </div>
        <LoadingScreen />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}