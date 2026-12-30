// Iris — service worker de la version web (25/12/2026)
//  - hors ligne : la page et les fichiers de l'app sont gardés dans le navigateur ; sans réseau, Iris s'ouvre
//    quand même et chaque écran montre ce qu'il affichait la dernière fois (src/utils/screenCache.ts) ;
//  - notifications du navigateur : affichage (message chiffré envoyé par l'Edge Function web-push) et
//    ouverture du bon écran au clic (src/web/setup.web.ts).
// VERSION et PRECACHE sont remplis à la construction (scripts/web/finish_build.js) ; tels quels ici
// (développement), rien n'est gardé.
const VERSION = '5190e98dce2cc50c';
const PRECACHE = ["index.html","manifest.webmanifest","icon-192.png","badge-96.png","_expo/static/js/web/AppEntry-5190e98dce2cc50c4b9c3c7a470f9d6e.js","assets/assets/fonts/web/Fraunces_600SemiBold.bc09824941d0e69fcc01416c35c2512d.ttf","assets/assets/fonts/web/Fraunces_700Bold.e90c58aeee7a46b5fd0b4b869948f572.ttf","assets/assets/fonts/web/Inter_400Regular.f5cbf57fa0d61dfef78808b64309e46e.ttf","assets/assets/fonts/web/Inter_500Medium.67cb295f3d986ae3dfba6b564b0c6e5c.ttf","assets/assets/fonts/web/Inter_600SemiBold.05d3c21b797788595502f45e5a5591ca.ttf","assets/assets/fonts/web/Inter_700Bold.c0e8f1f40c9cdec5a61c1b40bcc84cca.ttf","assets/assets/fonts/web/Ionicons.73a91fb918673afa79150c4f6aefb673.ttf"];
const CACHE = 'iris-' + VERSION;
const SCOPE = self.registration.scope; // https://moniris.app/app/
const PAGE = new URL('index.html', SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (PRECACHE.length) {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE.map((p) => new URL(p, SCOPE).href));
    }
    await self.skipWaiting();
  })());
});

// Nouvelle version : les copies des anciennes sont effacées
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('iris-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || VERSION === 'dev') return;
  const url = new URL(req.url);
  // Base de données, images des sources, API : toujours le réseau (jamais de copie ici)
  if (!url.href.startsWith(SCOPE)) return;

  // La page : la plus récente si le réseau répond, sinon la copie
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(PAGE, copy));
        }
        return res;
      } catch {
        return (await caches.match(PAGE)) || Response.error();
      }
    })());
    return;
  }

  // Fichiers de l'app (leur nom change à chaque version) : la copie d'abord
  event.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && (url.pathname.includes('/_expo/') || url.pathname.includes('/assets/'))) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  })());
});

// ── Notifications ───────────────────────────────────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'Sukio', {
    body: d.body || '',
    icon: new URL('icon-192.png', SCOPE).href,
    badge: new URL('badge-96.png', SCOPE).href,
    tag: d.tag || undefined,
    data: { path: typeof d.path === 'string' ? d.path : '' },
    lang: 'fr',
  }));
});

// Clic : l'onglet d'Iris déjà ouvert va sur l'écran (message à setup.web.ts), sinon un nouvel onglet
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.path) || '';
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((c) => c.url.startsWith(SCOPE));
    if (win) {
      win.postMessage({ type: 'iris-open', path });
      return win.focus();
    }
    return self.clients.openWindow(SCOPE + (path ? '#/' + path : ''));
  })());
});
