'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { signOutCompletely } from '@/lib/signOut';
import { useApp } from '@/components/AppProviders';

export default function SignOutButton() {
  const supabase = createClient();
  const router = useRouter();
  const { t } = useApp();

  const signOut = async () => {
    await signOutCompletely(supabase);
    router.replace('/login');
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={signOut}
      className="flex items-center justify-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface p-gutter-md text-error hover:border-outline transition-colors duration-state-change w-full"
    >
      <LogOut className="w-4 h-4" aria-hidden="true" />
      <span className="font-label text-label-lg">{t('settings.signOut')}</span>
    </button>
  );
}