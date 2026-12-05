// Corner : cache pour fonctionner hors ligne.
// La page (index.html) est toujours demandée au réseau d'abord : dès qu'il y a du réseau,
// l'app affiche la dernière version publiée. Sans réseau, elle utilise la copie en cache.
// Les autres fichiers (polices, icônes, bibliothèque) viennent du cache, rafraîchi en arrière-plan.
// Seuls les fichiers de l'app (même origine) sont mis en cache : jamais les appels à Supabase.
const CACHE = 'corner-v12';
const FILES = ['./', './index.html', './manifest.webmanifest', './supabase.js', './fonts/barlow-condensed-latin-800-italic.woff2', './fonts/barlow-latin-500-normal.woff2', './fonts/barlow-latin-700-normal.woff2', './icon-192-v2.png', './icon-512-v2.png', './apple-touch-icon-v2.png'];

self.addEventListener('install', e => {
  // cache: 'reload' contourne le cache HTTP du navigateur, pour ne jamais enregistrer une ancienne version.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');

  if (isPage) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(r => {
          if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
          return r;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      const net = fetch(req, { cache: 'no-cache' }).then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
