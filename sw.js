/**
 * MovieSearch service worker.
 *
 * Three jobs, in priority order:
 *  1. Keep the shell instant — index.html and hashed assets are cached.
 *  2. Let a visited film page open offline — API responses are cached and
 *     served as a fallback when the network is gone.
 *  3. Keep artwork cheap — TMDB images are large and immutable; cache them
 *     with a size cap instead of refetching on every scroll.
 *
 * All paths are relative so the same file works at a domain root and under a
 * GitHub Pages sub-path.
 */

const VERSION = 'v1';
const SHELL_CACHE = `moviesearch-shell-${VERSION}`;
const ASSET_CACHE = `moviesearch-assets-${VERSION}`;
const IMAGE_CACHE = `moviesearch-images-${VERSION}`;
const API_CACHE = `moviesearch-api-${VERSION}`;

const SHELL = ['./', './index.html'];
const MAX_IMAGES = 240;
const MAX_API = 120;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, API_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** Drop the oldest entries once a cache grows past its cap. */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((key) => cache.delete(key)));
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, cacheName, max) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      if (max) void trim(cacheName, max);
    }
    return response;
  } catch (error) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;

  // A navigation is always the same document (hash routing), so a cached
  // index.html is a complete answer when the network is unavailable.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match(request)) ?? (await cache.match('./index.html')) ?? Response.error();
      }),
    );
    return;
  }

  if (url.hostname === 'image.tmdb.org') {
    event.respondWith(
      cacheFirst(request, IMAGE_CACHE).then(async (response) => {
        void trim(IMAGE_CACHE, MAX_IMAGES);
        return response;
      }),
    );
    return;
  }

  if (url.hostname === 'api.tmdb.org' || url.hostname === 'api.themoviedb.org') {
    event.respondWith(networkFirst(request, API_CACHE, MAX_API));
    return;
  }

  if (url.origin === self.location.origin) {
    // Hashed build assets never change; everything else stays fresh-first.
    if (/\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css|woff2?)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(request, ASSET_CACHE));
      return;
    }
    if (/\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(request, ASSET_CACHE));
    }
  }
});
