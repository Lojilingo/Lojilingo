const CACHE_NAME = 'lojilingo-v1.0.0';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/github-landing.html',
  '/manifest.json',
  '/favicon.svg',
  '/favicon.ico',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/maskable-icon-512x512.png'
];

// 1. Kurulum (Install) - Statik Varlıkları Önbelleğe Al
self.addEventListener('install', (event) => {
  self.skipWaiting(); // Yeni Service Worker'ı hemen aktif et
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Statik varlıklar önbelleğe alınıyor...');
      return cache.addAll(STATIC_ASSETS);
    })
  );
});

// 2. Aktivasyon (Activate) - Eski Önbellekleri Temizle
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Eski önbellek temizlendi:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim()) // Tüm sekmeleri anında devral
  );
});

// 3. İstek Yakalama (Fetch) - Ağ Öncelikli ve Önbellek Korumalı (Network First + Fallback)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html') || caches.match('/');
          }
        });
      })
  );
});
