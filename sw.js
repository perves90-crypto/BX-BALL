const CACHE_NAME = 'bx-ball-v1';
const APP_FILES = ['./', './index.html', './manifest.json'];
const THREE_MODULE = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES);
    // Pre-cache Three.js while online so the game can start offline later.
    try {
      const response = await fetch(THREE_MODULE, { mode: 'cors' });
      if (response.ok) await cache.put(THREE_MODULE, response);
    } catch (error) {
      // The app shell still installs; Three.js will be cached on a later online visit.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('bx-ball-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isThree = request.url === THREE_MODULE;
  if (url.origin === self.location.origin || isThree) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
