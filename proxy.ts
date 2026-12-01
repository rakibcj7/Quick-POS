import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Keep the session cookie for a year so users stay signed in across app restarts.
const SESSION_MAX_AGE = 60 * 60 * 24 * 365;

export default async function proxy(request: NextRequest) {
  // The OAuth callback must read the verifier cookie untouched. Auth continuation
  // and recovery also need their public sessions, while policy pages and the
  // generated share image must be reachable without a POS account.
  if (request.nextUrl.pathname.startsWith('/auth/callback') ||
      request.nextUrl.pathname === '/auth/continue' ||
      request.nextUrl.pathname === '/reset-password' ||
      request.nextUrl.pathname === '/opengraph-image' ||
      request.nextUrl.pathname === '/privacy' ||
      request.nextUrl.pathname === '/cookies' ||
      request.nextUrl.pathname === '/contact') {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, { ...options, maxAge: SESSION_MAX_AGE });
          });
        },
      },
    }
  );

  // Validate the session with the Supabase Auth server (getUser) exactly once
  // here. A network failure is different from an explicit unauthenticated
  // response: the former allows the offline shell to load, while the latter
  // means the user is genuinely signed out and must be redirected.
  let user = null;
  let reached = true;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      const code = String(error.code ?? '').toUpperCase();
      const status = (error as { status?: number }).status;
      const message = String(error.message ?? '').toLowerCase();
      const unauthenticated = code === 'AUTH_SESSION_MISSING' ||
        code === 'REFRESH_TOKEN_NOT_FOUND' ||
        code === 'INVALID_REFRESH_TOKEN' ||
        status === 401 ||
        message.includes('auth session missing') ||
        message.includes('invalid jwt') ||
        message.includes('jwt expired') ||
        message.includes('refresh token not found') ||
        message.includes('invalid refresh token');
      reached = unauthenticated ? true : false;
    }
    user = data.user;
  } catch {
    reached = false;
    user = null;
  }

  const isLoginPage = request.nextUrl.pathname.startsWith('/login');

  // Only redirect to /login when we actually reached Supabase and there is no
  // session. Offline (getUser threw) we pass through so cached pages load.
  if (reached && !user && !isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Keep an already signed-in user out of the login form.
  if (reached && user && isLoginPage) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Expose the authenticated user to Server Components via headers so they
  // never need to re-validate (and never trigger another token refresh).
  const userId = user?.id ?? '';
  const userName = user?.user_metadata?.name ?? '';
  request.headers.set('x-user-id', userId);
  request.headers.set('x-user-name', encodeURIComponent(userName));

  const response = NextResponse.next({ request });
  supabaseResponse.cookies.getAll().forEach((c) => response.cookies.set(c));
  response.headers.set('x-user-id', userId);
  response.headers.set('x-user-name', encodeURIComponent(userName));
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)'],
};
