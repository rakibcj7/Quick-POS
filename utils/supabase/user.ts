import { headers } from 'next/headers';

export type CurrentUser = { id: string; name: string };

// Reads the authenticated user set by middleware. Returns null when the
// request is unauthenticated. This never triggers a Supabase token refresh,
// so it is safe to call from any Server Component without logout races.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const h = await headers();
  const id = h.get('x-user-id');
  if (!id) return null;
  const rawName = h.get('x-user-name') ?? '';
  let name = '';
  try {
    name = decodeURIComponent(rawName);
  } catch {
    name = rawName;
  }
  return { id, name };
}