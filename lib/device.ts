'use client';

import { createClient } from '@/utils/supabase/client';

const KEY = 'qpos_device_id';

export function getDeviceId(): string {
  if (typeof window === 'undefined') return '';
  let id = window.localStorage.getItem(KEY);
  if (!id) {
    id = newId();
    window.localStorage.setItem(KEY, id);
  }
  return id;
}

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `dev-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

function deviceName(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/android/i.test(ua)) return 'Android device';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS device';
  if (/windows/i.test(ua)) return 'Windows PC';
  if (/macintosh|mac os/i.test(ua)) return 'Mac';
  if (/linux/i.test(ua)) return 'Linux device';
  return 'Device';
}

function decodeJwt(token: string): any {
  try {
    const part = token.split('.')[1];
    return JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return {};
  }
}

async function currentSessionId(): Promise<string | null> {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return null;
    return decodeJwt(session.access_token).session_id ?? null;
  } catch {
    return null;
  }
}

async function register(supabase: any, deviceId: string, claim = false): Promise<void> {
  const sid = await currentSessionId();
  if (!sid) return;
  await supabase.rpc('register_device', {
    p_session_id: sid,
    p_device_id: deviceId,
    p_device_name: deviceName(),
    p_claim: claim,
  });
}

export type DeviceState =
  | { status: 'ok' }
  | { status: 'conflict'; other: { device_name: string; last_seen: string } }
  | { status: 'error' };

export async function ensureDevice(): Promise<DeviceState> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { status: 'error' };
    const did = getDeviceId();
    const { data } = await supabase.from('devices').select('*').eq('owner_id', user.id).maybeSingle();
    if (!data) {
      await register(supabase, did);
      return { status: 'ok' };
    }
    if (data.device_id === did) {
      await register(supabase, did);
      return { status: 'ok' };
    }
    return { status: 'conflict', other: { device_name: data.device_name || 'another device', last_seen: data.last_seen } };
  } catch {
    return { status: 'error' };
  }
}

export async function claimDevice(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    await register(supabase, getDeviceId(), true);
    return true;
  } catch {
    return false;
  }
}

export async function checkDevice(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return true;
    const did = getDeviceId();
    const { data } = await supabase.from('devices').select('device_id').eq('owner_id', user.id).maybeSingle();
    if (!data) return true;
    return data.device_id === did;
  } catch {
    return true;
  }
}