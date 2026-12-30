/* sw.js — 《저승창구 49번》 Offline-First Service Worker (v2.6.0) */
const CACHE_NAME = 'desk49-v2.6.0';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './src/data.js',
  './src/engine.js',
  './src/audio.js',
  './src/renderer.js',
  './src/main.js',
  './src/report_card.js',
  './src/monetization.js',
  './src/i18n.js',
  './assets/bgm_desk49.mp3',
  './assets/booth_bg.webp',
  './assets/hanji_desk.webp',
  './assets/title_keyart.webp',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/char_merchant_surface.webp',
  './assets/char_merchant_truth.webp',
  './assets/char_scholar_surface.webp',
  './assets/char_scholar_truth.webp',
  './assets/char_grandma_surface.webp',
  './assets/char_grandma_truth.webp',
  './assets/char_youth_surface.webp',
  './assets/char_youth_truth.webp',
  './assets/char_noble_surface.webp',
  './assets/char_noble_truth.webp',
  './assets/char_officer_surface.webp',
  './assets/char_officer_truth.webp',
  './assets/char_monk_surface.webp',
  './assets/char_monk_truth.webp',
  './assets/char_chef_surface.webp',
  './assets/char_chef_truth.webp',
  './assets/char_shaman_surface.webp',
  './assets/char_shaman_truth.webp',
  './assets/char_fisher_surface.webp',
  './assets/char_fisher_truth.webp',
  './assets/char_student_surface.webp',
  './assets/char_student_truth.webp',
  './assets/char_gisaeng_surface.webp',
  './assets/char_gisaeng_truth.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => {
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    }),
  );
});
