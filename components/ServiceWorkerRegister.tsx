'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegister() {
  useEffect(() => {
    const onOfflineLinkClick = (event: MouseEvent) => {
      if (navigator.onLine) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      window.location.assign(url.pathname + url.search + url.hash);
    };
    document.addEventListener('click', onOfflineLinkClick, true);

    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const onLoad = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // ignore registration failures (e.g. unsupported/insecure context)
      });
    };
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad);
    return () => {
      document.removeEventListener('click', onOfflineLinkClick, true);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  return null;
}