// Supabase Auth Hook (Before User Token Created)
// Embeds the session's device_id into the access token so RLS/triggers can
// reject writes from a device that is no longer the active session.
//
// Deploy: supabase functions deploy auth-hook
// Then set the hook URL in Dashboard > Authentication > Hooks (Before User Token Created)
//   https://<project>.supabase.co/functions/v1/auth-hook
// and add the hook secret if required.

import { createClient } from 'jsr:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const userId = body?.user_id;
    const sessionId = body?.session_id ?? body?.claims?.session_id ?? null;

    console.log('Auth hook called:', { userId, sessionId, hasClaims: !!body?.claims });

    let deviceId: string | null = null;
    if (userId && sessionId) {
      const admin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );
      const { data, error } = await admin
        .from('session_devices')
        .select('device_id')
        .eq('session_id', sessionId)
        .maybeSingle();
      
      console.log('session_devices lookup:', { sessionId, data, error });
      deviceId = data?.device_id ?? null;
    }

    console.log('Auth hook returning:', { deviceId });
    return new Response(JSON.stringify({ claims: { device_id: deviceId } }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('Auth hook error:', e);
    // Fail open: no device claim -> writes allowed (safe rollout).
    return new Response(JSON.stringify({ claims: {} }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
});