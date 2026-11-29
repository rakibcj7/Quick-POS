import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/utils/supabase/user';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Users, Wallet, BarChart3, Settings, ChevronRight } from 'lucide-react';
import AppShell from '@/components/AppShell';
import SignOutButton from '@/components/SignOutButton';

export default async function MorePage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const userId = user.id;

  const { data: shop } = await supabase.from('shops').select('id, name, phone, address').eq('owner_id', userId).maybeSingle();
  if (!shop) redirect('/setup');

  const { count: customerCount } = await supabase
    .from('customers')
    .select('id', { count: 'exact', head: true })
    .eq('shop_id', shop.id);

  const initials = (shop.name || 'Shop')
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const menu = [
    { label: 'Customers', desc: 'Saved contacts, dues & receipts', href: '/customers', icon: Users, count: customerCount ?? undefined, accent: true },
    { label: 'Expenses', desc: 'Daily shop costs & cash out', href: '/expenses', icon: Wallet },
    { label: 'Reports', desc: 'Sales, profit & due summary', href: '/reports', icon: BarChart3 },
    { label: 'Settings', desc: 'Shop profile, receipt & offline sync', href: '/settings', icon: Settings },
  ];

  return (
    <AppShell title="More" subtitle={shop.name}>
      {/* Shop identity */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline text-title-md shrink-0">
            {initials}
          </span>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-title text-title-md text-on-surface truncate">{shop.name}</span>
            <span className="font-body text-body-sm text-on-surface-variant truncate">
              {[shop.address, 'Owner'].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-label text-label-sm shrink-0">Active</span>
      </section>

      {/* Menu */}
      <section className="flex flex-col gap-gutter-sm" aria-label="More options">
        {menu.map(m => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="flex items-center justify-between gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg hover:border-outline transition-colors duration-state-change"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${m.accent ? 'bg-accent-container text-on-accent-container' : 'bg-surface-container text-on-surface'}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-title text-title-md text-on-surface truncate">{m.label}</span>
                  <span className="font-body text-body-sm text-on-surface-variant truncate">{m.desc}</span>
                </div>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                {m.count !== undefined && (
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-on-surface font-label text-label-sm tabular-nums">
                    {m.count}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </section>

      <SignOutButton />
    </AppShell>
  );
}