'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import BottomNav from '@/components/BottomNav';
import SyncPill from '@/components/SyncPill';

export const metadata = {
  title: 'Quick POS',
  description: 'Offline-first POS for small shops',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  if (loading) {
    return (
      <html lang="en">
        <body className="bg-[#f8f8f7] text-black">Loading&#8230;</body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#f8f8f7] text-black">
        <header className="app-header sticky top-0 z-30 bg-[#f8f8f7]/80 backdrop-blur border-b border-gray-200">
          <div className="header-inner px-4 py-3 flex items-center justify-between">
            <a href="/" className="header-brand flex items-center gap-2 hover:opacity-90 transition-opacity">
              <span className="brand-mark">🏪</span>
              <span className="font-bold text-xl tracking-tight">Quick POS</span>
            </a>
            <div className="flex items-center gap-2">
              <SyncPill />
              <a href="/settings" className="settings-link p-2 text-gray-600 hover:text-black rounded-lg transition-colors" aria-label="Settings">
                ⚙️
              </a>
              {session && (
                <button onClick={() => supabase.auth.signOut()} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" aria-label="Sign out">
                  🚪
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="app-main flex-1 pb-24 px-4">
          {children}
        </main>

        <BottomNav />
      </body>
    </html>
  );
}
