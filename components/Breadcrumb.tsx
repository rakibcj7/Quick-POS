'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

const LABELS: Record<string, string> = {
  products: 'Products',
  sales: 'Sales',
  customers: 'Customers',
  expenses: 'Expenses',
  reports: 'Reports',
  settings: 'Settings',
  more: 'More',
  dashboard: 'Dashboard',
  new: 'New',
  edit: 'Edit',
};

function labelFor(segment: string): string {
  return LABELS[segment] ?? 'Details';
}

export default function Breadcrumb() {
  const pathname = usePathname() || '/';
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant">
        <Home className="w-4 h-4" aria-hidden="true" />
        <span className="text-on-surface">Home</span>
      </nav>
    );
  }

  let hrefAcc = '';
  const crumbs = segments.map((seg, i) => {
    hrefAcc += `/${seg}`;
    return {
      label: labelFor(seg),
      href: hrefAcc,
      current: i === segments.length - 1,
    };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant min-w-0 overflow-hidden">
      <Link href="/" aria-label="Home" className="p-0.5 rounded hover:text-on-surface transition-colors duration-state-change shrink-0">
        <Home className="w-4 h-4" aria-hidden="true" />
      </Link>
      <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex items-center gap-gutter-xs min-w-0">
          {c.current ? (
            <span className="text-on-surface truncate" aria-current="page">{c.label}</span>
          ) : (
            <Link href={c.href} className="hover:text-on-surface transition-colors duration-state-change truncate">{c.label}</Link>
          )}
          {!c.current && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />}
        </span>
      ))}
    </nav>
  );
}