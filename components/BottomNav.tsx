'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Receipt, Package, Users, BarChart3 } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home', href: '/', icon: House, end: true },
  { label: 'Sales', href: '/sales', icon: Receipt },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] pt-1"
      role="navigation"
      aria-label="Bottom Navigation"
    >
      <div className="flex items-center justify-around px-2 h-16">
        {NAV_ITEMS.map(({ label, href, icon: Icon, end }) => {
          const isActive = end ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center gap-1 px-2 py-1.5 rounded-lg transition-colors"
              style={{
                backgroundColor: isActive ? 'rgba(220, 38, 38, 0.1)' : 'transparent',
                color: isActive ? '#dc2626' : '#6b7280',
              }}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-2'}`} aria-hidden="true" />
              <span className={`text-xs font-medium ${isActive ? 'font-bold' : ''}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
