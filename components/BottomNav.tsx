'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Package, Receipt, Menu, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home', href: '/', icon: House, end: true },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'POS', href: '/sales/new', icon: Plus, center: true },
  { label: 'Sales', href: '/sales', icon: Receipt },
  { label: 'More', href: '/more', icon: Menu, more: true },
];

const MORE_PREFIXES = ['/more', '/settings', '/customers', '/expenses', '/reports'];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 border-t border-outline-variant bg-surface pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="Bottom Navigation"
    >
      <div className="flex items-center justify-around px-2 h-16 max-w-5xl mx-auto">
        {NAV_ITEMS.map(({ label, href, icon: Icon, end, center, more }) => {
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
              <span className={`text-xs ${isActive ? 'font-bold' : 'font-medium'} ${center ? 'text-on-surface' : ''}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}