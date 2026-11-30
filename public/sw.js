const CACHE_NAME = 'quickpos-shell-v8';
const APP_SHELL = ['/', '/manifest.json', '/icon.svg'];

const OFFLINE_ROUTES = [
  '/', '/dashboard', '/sales', '/sales/new', '/products', '/products/new',
  '/customers', '/customers/new', '/expenses', '/suppliers', '/suppliers/new',
  '/reports', '/settings', '/more', '/setup', '/login'
];

async function cacheAsset(cache, url) {
  if (!url) return;
  try {
    const absolute = new URL(url, self.location.origin);
    if (absolute.origin !== self.location.origin) return;
    const response = await fetch(absolute, { cache: 'reload' });
    if (response.ok) await cache.put(absolute, response.clone());
  } catch {}
}

async function cacheOfflineApp(client) {
  const cache = await caches.open(CACHE_NAME);
  let completed = 0;

  for (const path of OFFLINE_ROUTES) {
    try {
      const documentResponse = await fetch(path, { cache: 'reload' });
      if (documentResponse.ok) {
        await cache.put(path, documentResponse.clone());
        const html = await documentResponse.clone().text();
        const refs = Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g), match => match[1]);
        await Promise.all(refs.map(ref => cacheAsset(cache, ref)));

        const rscResponse = await fetch(path, {
          cache: 'reload',
          headers: {
            'RSC': '1',
            'Next-Router-Prefetch': '1',
            'Accept': 'text/x-component',
          },
        });
        if (rscResponse.ok) {
          const rscKey = rscCacheKey(new Request(new URL(path, self.location.origin)));
          await cache.put(rscKey, rscResponse.clone());
        }
      }
    } catch {}

    completed++;
    if (client) client.postMessage({ type: 'OFFLINE_DOWNLOAD_PROGRESS', completed, total: OFFLINE_ROUTES.length });
  }

  if (client) client.postMessage({ type: 'OFFLINE_DOWNLOAD_COMPLETE', completed, total: OFFLINE_ROUTES.length });
}

function rscCacheKey(request) {
  const url = new URL(request.url);
  return new Request(new URL(`/__qpos_rsc__/${encodeURIComponent(url.pathname)}${url.search}`, self.location.origin));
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

  // OAuth callbacks contain one-time codes and must always reach the server.
  // Never cache or replay callback URLs from the service worker.
  if (url.pathname.startsWith('/auth/')) return;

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

  if (request.headers.has('rsc') || request.headers.get('accept')?.includes('text/x-component')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            caches.open(CACHE_NAME).then(cache => cache.put(rscCacheKey(request), response.clone()));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(rscCacheKey(request));
          if (cached) return cached;
          return new Response('', {
            status: 200,
            headers: { 'Content-Type': 'text/x-component' },
          });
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
