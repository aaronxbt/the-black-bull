const CACHE_VERSION = 'v4';
const CACHE_PREFIX = 'the-black-bull';
const APP_CACHE = `${CACHE_PREFIX}-app-${CACHE_VERSION}`;
const ASSET_CACHE = `${CACHE_PREFIX}-assets-${CACHE_VERSION}`;
const API_CACHE = `${CACHE_PREFIX}-api-${CACHE_VERSION}`;
const APP_SHELL = [
  '/',
  '/?source=pwa',
  '/arcade',
  '/token-data',
  '/balance-lookup',
  '/offline.html',
  '/manifest.json',
  '/black-bull-emblem.png',
  '/black-bull-192.png',
  '/black-bull-512.png',
  '/black-bull-maskable-512.png',
];
const MAX_ASSET_ENTRIES = 100;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.addAll(APP_SHELL);

    if (!self.registration.active) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith(`${CACHE_PREFIX}-`) && ![
        APP_CACHE,
        ASSET_CACHE,
        API_CACHE,
      ].includes(name))
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname === '/api/token-overview') {
    event.respondWith(networkFirstApi(request));
    return;
  }

  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (
    url.pathname.startsWith('/_next/static/') ||
    /\.(?:avif|css|gif|ico|jpe?g|js|png|svg|webp|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      LOCAL_HOSTS.includes(url.hostname)
        ? networkFirstAsset(request)
        : cacheFirstAsset(request),
    );
  }
});

async function networkFirstPage(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (await cache.match(request)) || (await cache.match('/offline.html'));
  }
}

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      return response;
    }
    if (response.status >= 500) {
      return (await cachedApiResponse(cache, request)) || response;
    }
    return response;
  } catch {
    return (await cachedApiResponse(cache, request)) || Response.json(
      { error: 'Market data is unavailable while offline.' },
      { status: 503 },
    );
  }
}

async function cachedApiResponse(cache, request) {
  const cached = await cache.match(request);
  if (!cached) return null;

  const data = await cached.json();
  return Response.json({ ...data, stale: true }, {
    headers: { 'X-Offline-Cache': 'true' },
  });
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    if (keys.length > MAX_ASSET_ENTRIES) {
      await cache.delete(keys[0]);
    }
  }
  return response;
}

async function networkFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}
