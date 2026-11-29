import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Keep the session cookie for a year so users stay signed in across app restarts.
const SESSION_MAX_AGE = 60 * 60 * 24 * 365;

export default async function proxy(request: NextRequest) {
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
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            supabaseResponse = NextResponse.next({
              request,
            });
            supabaseResponse.cookies.set(name, value, { ...options, maxAge: SESSION_MAX_AGE });
          });
        },
      },
    }
  );

  // Validate the session with the Supabase Auth server (getUser) exactly once
  // here. Pages must NOT call getSession()/getUser() again — that causes a
  // refresh-token rotation race that logs users out. getUser() also persists
  // any refreshed tokens via setAll below.
  let user = null;
  let reached = true;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    // Network/Supabase unreachable (offline). Do not redirect — let the
    // service worker serve the cached shell and the client AuthGuard decide.
    reached = false;
    user = null;
  }

  const isAuthPage = request.nextUrl.pathname.startsWith('/login') ||
    request.nextUrl.pathname.startsWith('/auth/callback');

  // Only redirect to /login when we actually reached Supabase and there is no
  // session. Offline (getUser threw) we pass through so cached pages load.
  if (reached && !user && !isAuthPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (reached && user && isAuthPage) {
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