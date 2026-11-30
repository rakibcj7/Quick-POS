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

async function register(supabase: any, deviceId: string, claim = false): Promise<void> {
  const { error } = await supabase.rpc('register_device', {
    p_device_id: deviceId,
    p_device_name: deviceName(),
    p_claim: claim,
  });
  if (error) {
    console.error('register_device error:', error);
    throw error;
  }
}

export type DeviceState =
  | { status: 'ok' }
  | { status: 'conflict'; other: { device_name: string; last_seen: string } }
  | { status: 'error' };

export async function ensureDevice(): Promise<DeviceState> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('ensureDevice: no user');
      return { status: 'error' };
    }
    const did = getDeviceId();
    console.log('ensureDevice: checking device for user', user.id, 'deviceId', did);
    const { data, error } = await supabase.from('devices').select('*').eq('owner_id', user.id).maybeSingle();
    if (error) {
      console.error('ensureDevice: query error', error);
      return { status: 'error' };
    }
    console.log('ensureDevice: existing device', data);
    if (!data) {
      console.log('ensureDevice: no device, registering');
      await register(supabase, did);
      return { status: 'ok' };
    }
    if (data.device_id === did) {
      console.log('ensureDevice: same device, re-registering');
      await register(supabase, did);
      return { status: 'ok' };
    }
    console.log('ensureDevice: conflict with', data.device_name);
    return { status: 'conflict', other: { device_name: data.device_name || 'another device', last_seen: data.last_seen } };
  } catch (error) {
    console.error('ensureDevice error:', error);
    return { status: 'error' };
  }
}

export async function claimDevice(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    
    console.log('claimDevice: registering device with claim=true');
    await register(supabase, getDeviceId(), true);
    console.log('claimDevice: success');
    return true;
  } catch (error) {
    console.error('claimDevice error:', error);
    return false;
  }
}

export async function checkDevice(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return true;
    const did = getDeviceId();
    const { data, error } = await supabase.from('devices').select('device_id').eq('owner_id', user.id).maybeSingle();
    if (error || !data) return false;
    return data.device_id === did;
  } catch {
    return false;
  }
}
