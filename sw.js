'use strict';
// Increment this version when publishing a new package.
const VERSION = '2026-12-24-transfer-check-1';
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = 'expression-palette-pwa:' + SCOPE.href + '|';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const appURL = new URL('index.html', SCOPE).href;
const shellURLs = [
  'index.html',
  'drive-config.js',
  'pwa.js',
  'manifest.webmanifest?v=2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png'
].map(path => new URL(path, SCOPE).href);
const shellSet = new Set(shellURLs);
const navigationPaths = new Set([SCOPE.pathname, new URL('index.html', SCOPE).pathname]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.addAll(shellURLs.map(url => new Request(url, {cache:'reload'})));
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Remove only old app-shell caches owned by this exact repository scope.
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function navigate(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && !response.redirected &&
        response.headers.get('content-type')?.includes('text/html')) {
      try { await cache.put(appURL, response.clone()); } catch {}
    }
    return response;
  } catch {
    const cached = await cache.match(appURL);
    return cached || new Response('オフライン用ファイルがありません。インターネットに接続して開いてください。', {
      status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
    });
  }
}

async function resource(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && !response.redirected) {
      try { await cache.put(request, response.clone()); } catch {}
    }
    return response;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin) return;
  // Do not cache registered images, uploads, other repositories, or external websites.
  if (request.mode === 'navigate' && navigationPaths.has(url.pathname)) {
    event.respondWith(navigate(request));
  } else if (shellSet.has(url.href)) {
    event.respondWith(resource(request));
  }
});
