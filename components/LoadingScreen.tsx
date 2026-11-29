'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CreditCard } from 'lucide-react';

// Show the boot splash only once per page-load session. Client-side navigations
// reuse the same JS context, so the splash won't reappear on every route change.
let hasBooted = false;

export default function LoadingScreen() {
  // Always start with 'show' so server and client render identical HTML.
  // The hasBooted check happens in useEffect after hydration.
  const [phase, setPhase] = useState<'show' | 'hide' | 'gone'>('show');
  const [loaded, setLoaded] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const started = useRef(false);

  // Hide the app until the splash finishes (pre-paint, avoids FOUC). Replaces the
  // old inline <Script> that React flagged during client render.
  useLayoutEffect(() => {
    if (!hasBooted) document.documentElement.classList.add('qpos-booting');
  }, []);

  const beginHide = useCallback(() => {
    if (started.current) return;
    started.current = true;
    hasBooted = true;
    setPhase('hide');
    document.documentElement.classList.remove('qpos-booting');
    setTimeout(() => setPhase('gone'), 600);
  }, []);

  useEffect(() => {
    if (hasBooted) {
      setPhase('gone');
      return;
    }
    const tMin = setTimeout(() => setMinElapsed(true), 1500);
    const tHard = setTimeout(beginHide, 5000);
    return () => { clearTimeout(tMin); clearTimeout(tHard); };
  }, [beginHide]);

  useEffect(() => {
    if (loaded && minElapsed) beginHide();
  }, [loaded, minElapsed, beginHide]);

  if (phase === 'gone') return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] h-[100dvh] w-screen bg-accent text-on-accent flex flex-col items-center justify-between px-gutter-lg pt-16 transition-opacity duration-500 ${
        phase === 'hide' ? 'opacity-0' : 'opacity-100'
      }`}
      style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}
      role="status"
      aria-label="Loading Quick POS"
    >
      <div aria-hidden="true" />

      <div className="flex flex-col items-center text-center gap-gutter-md sm:gap-gutter-lg">
        <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-lg">
          <CreditCard className="w-7 h-7 sm:w-8 sm:h-8 md:w-10 md:h-10" aria-hidden="true" />
        </div>
        <h1 className="font-headline text-headline-lg md:text-display-lg-mobile text-on-accent">Quick POS</h1>
        <div className="w-24 sm:w-28 md:w-32 h-1 rounded-full bg-on-accent/20 overflow-hidden" role="progressbar" aria-label="Loading application">
          <div className="h-full rounded-full bg-on-accent animate-qpos-loadbar" />
        </div>
      </div>

      <footer className="flex flex-col items-center gap-gutter-xs">
        <span className="font-label text-label-sm uppercase tracking-widest text-on-accent">from</span>
        <div className="bg-surface/70 rounded-xl px-gutter-md py-gutter-xs">
          <Image
            src="/horin-life-logo.png"
            alt="Horin Life — Smart solutions real growth"
            width={120}
            height={40}
            priority
            onLoad={() => setLoaded(true)}
            className="h-9 md:h-10 w-auto object-contain"
          />
        </div>
      </footer>
    </div>
  );
}
