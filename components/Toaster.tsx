'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { TOAST_EVENT } from '@/lib/toast';

export default function Toaster() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const msg = (event as CustomEvent).detail?.message;
      if (!msg) return;
      setMessage(msg);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(null), 2200);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 bottom-24 md:bottom-8 -translate-x-1/2 z-[70] inline-flex items-center gap-gutter-sm rounded-full bg-success text-on-success px-gutter-md py-gutter-sm shadow-md"
    >
      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="font-label text-label-md whitespace-nowrap">{message}</span>
    </div>
  );
}