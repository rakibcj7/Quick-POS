import type { Metadata, Viewport } from 'next';
import './globals.css';
import AppProviders from '@/components/AppProviders';
import LoadingScreen from '@/components/LoadingScreen';
import OfflineWarningDialog from '@/components/OfflineWarningDialog';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import Toaster from '@/components/Toaster';

export const metadata: Metadata = {
  title: 'Quick POS',
  description: 'Offline-first point-of-sale and shop management for small businesses.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://quick-pos-rakibgamecoc-hue.vercel.app'),
  openGraph: {
    type: 'website',
    siteName: 'Quick POS',
    title: 'Quick POS | Simple point of sale for your shop',
    description: 'Manage products, sales, customers, and shop records online or offline.',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Quick POS by Horin Life' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Quick POS | Simple point of sale for your shop',
    description: 'Manage products, sales, customers, and shop records online or offline.',
    images: ['/opengraph-image'],
  },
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
