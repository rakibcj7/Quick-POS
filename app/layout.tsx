import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Quick POS',
  description: 'Offline-first POS for small shops',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#f8f8f7] text-black">
        {children}
      </body>
    </html>
  );
}
