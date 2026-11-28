'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Package, Receipt, Users, BarChart3, Settings, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home', href: '/', icon: House, end: true },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Sales', href: '/sales', icon: Receipt },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();

  return (
    <aside
      className={`hidden md:flex md:flex-col shrink-0 border-r border-outline-variant bg-surface md:sticky md:top-0 md:h-screen p-gutter-lg gap-gutter-lg transition-[width] duration-surface-enter ${
        collapsed ? 'md:w-16' : 'md:w-60'
      }`}
    >
      <Link href="/" className="flex items-center gap-gutter-sm px-gutter-sm" title="Quick POS">
        <span className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center font-headline text-label-lg shrink-0">Q</span>
        {!collapsed && <span className="font-headline text-title-lg text-on-surface truncate">Quick POS</span>}
      </Link>

      <nav className="flex flex-col gap-gutter-xs" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ label, href, icon: Icon, end }) => {
          const isActive = end ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive ? 'bg-primary-container text-primary' : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/sales/new"
        title={collapsed ? 'New sale' : undefined}
        className={`mt-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors duration-state-change ${
          collapsed ? 'px-0' : ''
        }`}
      >
        <Plus className="w-5 h-5" aria-hidden="true" />
        {!collapsed && <span>New sale</span>}
      </Link>
    </aside>
  );
}