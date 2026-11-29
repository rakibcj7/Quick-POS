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
			aria-label={t('nav.bottom')}
		>
			<div className="flex items-stretch justify-between h-16 max-w-5xl mx-auto px-1">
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
							className="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-2 transition-colors"
							style={{ color: isActive ? '#dc2626' : '#6b7280' }}
						>
							{center ? (
								<span className="-mt-5 w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg ring-4 ring-surface">
									<Icon className="w-6 h-6" aria-hidden="true" />
								</span>
							) : (
								<span className="flex items-center justify-center h-6">
									<Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-2'}`} aria-hidden="true" />
								</span>
							)}
							<span className={`text-[10px] leading-none truncate max-w-full px-0.5 ${isActive ? 'font-bold' : 'font-medium'} ${center ? 'text-on-surface' : ''}`}>{t(key)}</span>
						</Link>
					);
				})}
			</div>
		</nav>
	);
}