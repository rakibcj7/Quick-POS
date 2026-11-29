import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import AppProviders from '@/components/AppProviders';
import LoadingScreen from '@/components/LoadingScreen';

export const metadata: Metadata = {
  title: 'Quick POS',
  description: 'Offline-first POS for small shops',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-background text-on-surface">
        <Script id="qpos-boot" strategy="beforeInteractive">
          {`document.documentElement.classList.add('qpos-booting');`}
        </Script>
        <div className="qpos-app min-h-screen flex flex-col">
          <AppProviders>{children}</AppProviders>
        </div>
        <LoadingScreen />
      </body>
    </html>
  );
}