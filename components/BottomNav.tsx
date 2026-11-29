'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Package, Receipt, Menu, Plus, Truck } from 'lucide-react';
import { useApp } from '@/components/AppProviders';

const NAV_ITEMS = [
  { key: 'nav.home', href: '/', icon: House, end: true },
  { key: 'nav.products', href: '/products', icon: Package },
  { key: 'nav.newSale', href: '/sales/new', icon: Plus, center: true },
  { key: 'nav.suppliers', href: '/suppliers', icon: Truck },
  { key: 'nav.sales', href: '/sales', icon: Receipt },
  { key: 'nav.more', href: '/more', icon: Menu, more: true },
];

const MORE_PREFIXES = ['/more', '/settings', '/customers', '/expenses', '/reports'];

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useApp();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 border-t border-outline-variant bg-surface pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="Bottom Navigation"
    >
      <div className="flex items-center justify-around px-2 h-16 max-w-5xl mx-auto">
        {NAV_ITEMS.map(({ key, href, icon: Icon, end, center, more }) => {
          const isActive = center
            ? pathname === href
            : more
            ? MORE_PREFIXES.some(p => pathname.startsWith(p))
            : end
            ? pathname === href
            : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center gap-1 px-2 py-1.5 rounded-lg transition-colors"
              style={{ color: isActive ? '#dc2626' : '#6b7280' }}
            >
              {center ? (
                <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
              ) : (
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-2'}`} aria-hidden="true" />
              )}
              <span className={`text-xs ${isActive ? 'font-bold' : 'font-medium'} ${center ? 'text-on-surface' : ''}`}>{t(key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}