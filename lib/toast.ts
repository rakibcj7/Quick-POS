'use client';

export const TOAST_EVENT = 'qpos:toast';

/**
 * Fire a minimal, transient confirmation toast. The <Toaster /> mounted in the
 * root layout listens for this event, so it survives client-side navigation.
 */
export function toast(message: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message } }));
}