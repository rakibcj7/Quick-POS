'use client';

import { usePathname } from 'next/navigation';
import { House, Package, Receipt, Menu, Plus } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import NavLink from '@/components/NavLink';

const MORE_PREFIXES = ['/more', '/settings', '/customers', '/expenses', '/reports'];

const LEFT_ITEMS = [
  { key: 'nav.home', href: '/', icon: House },
  { key: 'nav.products', href: '/products', icon: Package },
];

const RIGHT_ITEMS = [
  { key: 'nav.sales', href: '/sales', icon: Receipt },
  { key: 'nav.more', href: '/more', icon: Menu, more: true },
];

const CENTER_ITEM = { key: 'nav.newSale', href: '/sales/new', icon: Plus };

function isActive(pathname: string, item: { more?: boolean; href: string }) {
  if (item.more) return MORE_PREFIXES.some(p => pathname.startsWith(p));
  return pathname === item.href;
}

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useApp();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 border-t border-outline-variant bg-surface pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label={t('nav.bottom')}
    >
      <div className="relative flex items-center justify-between h-16 max-w-5xl mx-auto px-4">
        {/* Left items */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 pr-8">
          {LEFT_ITEMS.map(({ key, href, icon: Icon }) => {
            const active = isActive(pathname, { href });
            return (
              <NavLink
                key={href}
                href={href}
                className="flex flex-col items-center justify-center gap-1 py-2 transition-colors min-w-[48px] px-1"
                style={{ color: active ? '#dc2626' : '#6b7280' }}
              >
                <span className="flex items-center justify-center h-7">
                  <Icon className={`w-6 h-6 ${active ? 'stroke-[2.25]' : 'stroke-2'}`} aria-hidden="true" />
                </span>
                <span className={`text-[11px] leading-none truncate max-w-full px-1 ${active ? 'font-bold' : 'font-medium'}`}>{t(key)}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Center CTA — exactly middle */}
        <NavLink
          href={CENTER_ITEM.href}
          className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-10"
          aria-label={t('nav.newSale')}
        >
          <span className="-mt-1 w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg ring-4 ring-surface">
            <Plus className="w-8 h-8" aria-hidden="true" />
          </span>
        </NavLink>

        {/* Right items */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 pl-8">
          {RIGHT_ITEMS.map(({ key, href, icon: Icon, more }) => {
            const active = isActive(pathname, { href, more });
            return (
              <NavLink
                key={href}
                href={href}
                className="flex flex-col items-center justify-center gap-1 py-2 transition-colors min-w-[48px] px-1"
                style={{ color: active ? '#dc2626' : '#6b7280' }}
              >
                <span className="flex items-center justify-center h-7">
                  <Icon className={`w-6 h-6 ${active ? 'stroke-[2.25]' : 'stroke-2'}`} aria-hidden="true" />
                </span>
                <span className={`text-[11px] leading-none truncate max-w-full px-1 ${active ? 'font-bold' : 'font-medium'}`}>{t(key)}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
