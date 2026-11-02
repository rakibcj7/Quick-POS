import React from 'react';
import { Link } from 'react-router-dom';
import { Settings } from 'lucide-react';
import SyncPill from './SyncPill';
import BottomNav from './BottomNav';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100 shadow-xs">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="text-xl font-bold text-primary-600 tracking-tight hover:opacity-90 transition-opacity"
          >
            Quick POS
          </Link>
          <div className="flex items-center gap-2">
            <SyncPill />
            <Link
              to="/settings"
              className="p-2 text-gray-500 hover:text-primary-600 active:bg-gray-100 rounded-xl transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-20">
        {children}
      </main>

      {/* Fixed Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
