import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const error = url.searchParams.get('error_description') || url.searchParams.get('error');
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next');
  const isPasswordRecovery = next === '/reset-password' ||
    url.searchParams.get('type') === 'recovery' ||
    url.searchParams.get('flow') === 'recovery';

  if (error) {
    const destination = new URL('/auth/continue', url.origin);
    destination.searchParams.set('error', error);
    return NextResponse.redirect(destination);
  }

  if (!code) {
    const destination = new URL('/auth/continue', url.origin);
    destination.searchParams.set('error', 'callback_failed');
    return NextResponse.redirect(destination);
  }

  try {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      const destination = new URL('/auth/continue', url.origin);
      destination.searchParams.set('error', exchangeError.message);
      return NextResponse.redirect(destination);
    }

    if (isPasswordRecovery) {
      return NextResponse.redirect(new URL('/reset-password', url.origin));
    }

    if (next === '/login') {
      return NextResponse.redirect(new URL('/login?recovery=1', url.origin));
    }

    return NextResponse.redirect(new URL('/auth/continue', url.origin));
  } catch {
    const destination = new URL('/auth/continue', url.origin);
    destination.searchParams.set('error', 'callback_failed');
    return NextResponse.redirect(destination);
  }
}
