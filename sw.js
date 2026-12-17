const CACHE_NAME = 'diablo-garfield-v2';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './js/sprites.js',
  './js/story-and-dungeons.js',
  './js/event-store.js',
  './js/gamepad.js',
  './js/touch-controls.js',
  './js/game.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

const SPRITE_ASSETS = [
  './sprites/garfield-walk.jpg',
  './sprites/garfield-jump.jpg',
  './sprites/garfield-swipe.jpg',
  './sprites/garfield-slam.jpg',
  './sprites/enemy-imp.jpg',
  './sprites/enemy-scale.jpg',
  './sprites/enemy-spider.jpg',
  './sprites/enemy-raisin.jpg',
  './sprites/enemy-skeleton.jpg',
  './sprites/char-arlene.jpg',
  './sprites/char-binky.jpg',
  './sprites/char-jon.jpg',
  './sprites/char-liz.jpg',
  './sprites/char-lord-monday.jpg',
  './sprites/char-mailman.jpg',
  './sprites/char-nermal.jpg',
  './sprites/char-odie.jpg',
  './sprites/lasagna-splat.jpg'
];

function toCleanCacheUrl(reqUrl) {
  const u = new URL(reqUrl);
  u.search = '';
  u.hash = '';
  return u.toString();
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      await Promise.allSettled(SPRITE_ASSETS.map((url) => cache.add(url)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const cleanUrl = toCleanCacheUrl(req.url);
  const isDocOrCode =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.json');

  if (isDocOrCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(cleanUrl, copy));
          }
          return res;
        })
        .catch(async () => {
          const hit = (await caches.match(cleanUrl)) ||
            (await caches.match(req, { ignoreSearch: true }));
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        })
    );
    return;
  }

  // Images & sprites: stale-while-revalidate ignoring cache-bust query strings
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = (await cache.match(cleanUrl)) ||
        (await cache.match(req, { ignoreSearch: true }));
      const netPromise = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            cache.put(cleanUrl, res.clone());
          }
          return res;
        })
        .catch(() => cached);
      return cached || netPromise;
    })
  );
});
