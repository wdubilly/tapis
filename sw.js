// Mode hors ligne : l'appli est servie depuis le cache si le réseau manque.
// Pages de l'appli : réseau d'abord (pour recevoir les mises à jour), cache en secours.
// Polices Google : cache d'abord. YouTube et le reste : jamais mis en cache.
const C = 'tapis-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin)
    e.respondWith(fetch(r).then(res => put(r, res)).catch(() => caches.match(r, {ignoreSearch:true}).then(m => m || caches.match('./'))));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => put(r, res))));
});
