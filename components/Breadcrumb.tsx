'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';
import { useApp } from '@/components/AppProviders';

const KEY_BY_SEGMENT: Record<string, string> = {
  products: 'nav.products',
  sales: 'nav.sales',
  customers: 'nav.customers',
  expenses: 'nav.expenses',
  reports: 'nav.reports',
  settings: 'nav.settings',
  more: 'nav.more',
  dashboard: 'nav.dashboard',
  new: 'nav.new',
  edit: 'nav.edit',
};

export default function Breadcrumb() {
  const pathname = usePathname() || '/';
  const { t } = useApp();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav aria-label={t('common.breadcrumb')} className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant">
        <Home className="w-4 h-4" aria-hidden="true" />
        <span className="text-on-surface">{t('nav.home')}</span>
      </nav>
    );
  }

  let hrefAcc = '';
  const crumbs = segments.map((seg, i) => {
    hrefAcc += `/${seg}`;
    return {
      label: KEY_BY_SEGMENT[seg] ? t(KEY_BY_SEGMENT[seg]) : t('nav.details'),
      href: hrefAcc,
      current: i === segments.length - 1,
    };
  });

  return (
    <nav aria-label={t('common.account')} className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant min-w-0 overflow-hidden">
      <Link href="/" aria-label={t('nav.home')} className="p-0.5 rounded hover:text-on-surface transition-colors duration-state-change shrink-0">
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