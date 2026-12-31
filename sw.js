'use strict';
// Increment this version when publishing a new package.
const VERSION = '2026-12-31-bulk-direct-transfer-44107a781d';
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

// Named image URLs are local responses to controlled palette pages only.
// A missing image or unsupported request fails locally; never hits GitHub.
const namedPrefix = new URL('__palette_named_image__/', SCOPE).pathname;
const namedTypes = {'png':'image/png','jpg':'image/jpeg','gif':'image/gif','webp':'image/webp'};
function namedFailure(status=404){return new Response('画像がありません。',{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}})}
function readNamedImage(key){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('ExpressionPaletteFresh_2026',2);
    req.onupgradeneeded=()=>{req.transaction.abort();reject(Error('画像保存領域が未作成です'))};
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;let tx;
      try{tx=db.transaction('images','readonly');const r=tx.objectStore('images').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.oncomplete=tx.onabort=tx.onerror=()=>db.close()}
      catch(e){db.close();reject(e)}
    };
  });
}
async function namedImage(event,url){
  try{
    if(!event.clientId||event.request.destination!=='image')return namedFailure(403);
    const client=await self.clients.get(event.clientId);
    if(!client)return namedFailure(403);
    const from=new URL(client.url);
    if(from.origin!==SCOPE.origin||!navigationPaths.has(from.pathname))return namedFailure(403);
    const parts=url.pathname.slice(namedPrefix.length).split('/');
    if(parts.length!==2)return namedFailure();
    const key=decodeURIComponent(parts[0]),filename=decodeURIComponent(parts[1]),ext=filename.split('.').pop(),mime=namedTypes[ext];
    if(!/^[-A-Za-z0-9_]{1,200}$/.test(key)||!mime||!filename||filename.length>110||/[\/:*?"<>|@\x00-\x1f\x7f]/.test(filename))return namedFailure();
    const blob=await readNamedImage(key);
    if(!(blob instanceof Blob)||!blob.size||(blob.type&&blob.type!==mime))return namedFailure();
    // Explicit disposition and URL basename give native image drag a real name.
    const encoded=encodeURIComponent(filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
    return new Response(blob,{headers:{'Content-Type':mime,'Content-Disposition':"inline; filename*=UTF-8''"+encoded,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
  }catch{return namedFailure()}
}
self.addEventListener('message',event=>{
  if(event.data?.kind==='palette-named-image-v1-check')event.ports[0]?.postMessage({kind:'palette-named-image-v1-ready'});
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin) return;
  if(url.pathname.startsWith(namedPrefix)){event.respondWith(namedImage(event,url));return;}
  // Do not cache registered images, uploads, other repositories, or external websites.
  if (request.mode === 'navigate' && navigationPaths.has(url.pathname)) {
    event.respondWith(navigate(request));
  } else if (shellSet.has(url.href)) {
    event.respondWith(resource(request));
  }
});
