const CACHE_NAME = 'quickpos-shell-v5';
const APP_SHELL = ['/', '/manifest.json', '/icon.svg'];

const OFFLINE_ROUTES = [
  '/', '/dashboard', '/sales', '/sales/new', '/products', '/products/new',
  '/customers', '/customers/new', '/expenses', '/suppliers', '/suppliers/new',
  '/reports', '/settings', '/more', '/setup', '/login'
];

async function cacheOfflineApp(client) {
  const cache = await caches.open(CACHE_NAME);
  let completed = 0;
  for (const path of OFFLINE_ROUTES) {
    try {
      const response = await fetch(path, { cache: 'reload' });
      if (response.ok) {
        await cache.put(path, response.clone());
        const html = await response.clone().text();
        const assets = new Set(Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g)).map(match => match[1]).filter(src => src.startsWith('/_next/static/') && !src.includes('font')));
        await Promise.all(Array.from(assets).map(async asset => {
          try {
            const assetResponse = await fetch(asset, { cache: 'reload' });
            if (assetResponse.ok) await cache.put(asset, assetResponse.clone());
          } catch {}
        }));
      }
    } catch {}
    completed++;
    client.postMessage({ type: 'OFFLINE_DOWNLOAD_PROGRESS', completed, total: OFFLINE_ROUTES.length });
  }
  client.postMessage({ type: 'OFFLINE_DOWNLOAD_COMPLETE', completed, total: OFFLINE_ROUTES.length });
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(APP_SHELL.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key.startsWith('quickpos-') && key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(JSON.stringify({ error: 'Offline — sync unavailable' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
      )
    );
    return;
  }

  if (request.mode === 'navigate') {
    // Network-first: always try to get the freshest page. Cache each route's
    // HTML under its own URL so any visited page is available offline.
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          // Fallback for a never-visited route: serve the app shell at '/'.
          return (await caches.match('/')) || (await caches.match('/manifest.json'));
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'CACHE_OFFLINE_APP') {
    event.waitUntil(cacheOfflineApp(event.source));
  }
});