'use client';

import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';

export default function LoadingScreen() {
  const [phase, setPhase] = useState<'show' | 'hide' | 'gone'>('show');

  useEffect(() => {
    const t1 = setTimeout(() => {
      setPhase('hide');
      document.documentElement.classList.remove('qpos-booting');
    }, 1700);
    const t2 = setTimeout(() => setPhase('gone'), 2300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-accent text-on-accent flex flex-col items-center justify-between px-gutter-lg py-16 md:py-gutter-xl transition-opacity duration-500 ${
        phase === 'hide' ? 'opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading Quick POS"
    >
      <div aria-hidden="true" />

      <div className="flex flex-col items-center text-center gap-gutter-md md:gap-gutter-lg">
        <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-lg">
          <CreditCard className="w-8 h-8 md:w-10 md:h-10" aria-hidden="true" />
        </div>
        <h1 className="font-headline text-headline-lg md:text-display-lg-mobile text-on-accent">Quick POS</h1>
        <div className="w-24 md:w-32 h-1 rounded-full bg-on-accent/20 overflow-hidden" role="progressbar" aria-label="Loading application">
          <div className="h-full rounded-full bg-on-accent animate-qpos-loadbar" />
        </div>
      </div>

      <footer className="flex flex-col items-center gap-gutter-xs pb-8 md:pb-12">
        <span className="font-label text-label-sm uppercase tracking-widest text-on-accent">from</span>
        <div className="bg-surface/70 rounded-xl px-gutter-md py-gutter-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://lh3.googleusercontent.com/aida/ALJJyrBAYjdNs3HTHpljWbck6zoe2S_VMuSycaw-SpOmbuU2ydSBli2uCVFlS8LBwZOV5sx4OTTx9iIGry3n6s5dhFrTXHTpvMsPGgV1pp1wdYfEJuxJIBB8NCuDW3TaYZ5MXU-QdqwMk4HFIVuiGQHbuh-TWo08Hg_Lcq53JLD1RBHyCtqGeQqPOSse4oGCXwE3aoNpro341hrIwIIp9Hf7xWYXlOgxGwQ0xFS1SuNQgo8-x8UcoDHqxAXngaxOONbeAUwU"
            alt="Horin Life — Smart solutions real growth"
            className="h-11 md:h-12 w-auto object-contain"
          />
        </div>
      </footer>
    </div>
  );
}