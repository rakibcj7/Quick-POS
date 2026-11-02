import React from 'react';
import { Link } from 'react-router-dom';
import { Settings, Store } from 'lucide-react';
import SyncPill from './SyncPill';
import BottomNav from './BottomNav';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f7] text-black">
      {/* Sticky Header */}
      <header className="app-header sticky top-0 z-30">
        <div className="header-inner">
          <Link to="/" className="header-brand hover:opacity-90 transition-opacity">
            <span className="brand-mark"><Store size={18} /></span><span>Quick POS<em>Store management</em></span>
          </Link>
          <div className="flex items-center gap-2">
            <SyncPill />
            <Link
              to="/settings"
              className="settings-link transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="app-main flex-1 pb-20">
        {children}
      </main>

      {/* Fixed Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
