const SW_HOST = (self.location.hostname || '').toLowerCase();
const IS_PREVIEW_HOST =
  SW_HOST === 'localhost' ||
  SW_HOST === '127.0.0.1' ||
  SW_HOST.endsWith('.run.app') ||
  SW_HOST.startsWith('ais-dev-') ||
  SW_HOST.startsWith('ais-pre-');

const CACHE_VERSION = 'v2';
const SHELL_CACHE = `scan-bhilai-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `scan-bhilai-runtime-${CACHE_VERSION}`;
const CATEGORY_CACHE = `scan-bhilai-categories-${CACHE_VERSION}`;
const FONT_CACHE = `scan-bhilai-fonts-${CACHE_VERSION}`;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
];

const ACTIVE_CACHES = new Set([SHELL_CACHE, RUNTIME_CACHE, CATEGORY_CACHE, FONT_CACHE]);

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      await Promise.all(keys.slice(0, keys.length - maxEntries).map((req) => cache.delete(req)));
    }
  } catch {
    // Ignore cache trim errors
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  if (IS_PREVIEW_HOST) return;
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          SHELL_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
  );
});

self.addEventListener('activate', (event) => {
  if (IS_PREVIEW_HOST) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.claim())
        .catch(() => undefined)
    );
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !ACTIVE_CACHES.has(key)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (IS_PREVIEW_HOST) return;
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept API calls or raw uploaded attachments
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/assets/aistudio/')) {
      return;
    }
  }

  // Google Fonts: Cache-First
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
          cache.put(request, response.clone()).catch(() => undefined);
          void trimCache(FONT_CACHE, 24);
        }
        return response;
      })
    );
    return;
  }

  // Ignore other cross-origin requests (Firebase, Firestore, Unsplash, YouTube, etc.)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: Network-First so new deploys appear immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          return cached || Response.error();
        })
    );
    return;
  }

  // Category images: Cache-First
  if (url.pathname.startsWith('/categories/') && /\.(?:jpg|jpeg|webp|png)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CATEGORY_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => undefined);
          void trimCache(CATEGORY_CACHE, 32);
        }
        return response;
      })
    );
    return;
  }

  // Hashed Vite static assets: Cache-First
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => undefined);
          void trimCache(RUNTIME_CACHE, 80);
        }
        return response;
      })
    );
  }
});
