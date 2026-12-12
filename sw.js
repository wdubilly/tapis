// Mode hors ligne : l'appli est servie depuis le cache si le réseau manque.
// Pages de l'appli : réseau d'abord, toujours revalidé (jamais de mélange ancien/nouveau avec le cache HTTP), cache en secours.
// Polices Google : cache d'abord. YouTube et le reste : jamais mis en cache.
const C = 'tapis-v10';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './css/themes.css',
  './css/app.css',
  './css/run.css',
  './css/hist.css',
  './css/media.css',
  './views/run.html',
  './views/prog.html',
  './views/media.html',
  './views/hist.html',
  './views/dev.html',
  './views/reg.html',
  './src/appearance.js',
  './src/backup.js',
  './src/bind-device.js',
  './src/bind-editor.js',
  './src/bind-media.js',
  './src/bind-profile.js',
  './src/bind-run.js',
  './src/bind-voice.js',
  './src/bpm.js',
  './src/config.js',
  './src/connection.js',
  './src/control.js',
  './src/courses.js',
  './src/dialog.js',
  './src/display.js',
  './src/dom.js',
  './src/editor.js',
  './src/energy.js',
  './src/entry.js',
  './src/format.js',
  './src/ftms.js',
  './src/generator.js',
  './src/gpx.js',
  './src/history.js',
  './src/histview.js',
  './src/hrsensor.js',
  './src/live.js',
  './src/log.js',
  './src/main.js',
  './src/mediadb.js',
  './src/mediaview.js',
  './src/music.js',
  './src/nav.js',
  './src/orient.js',
  './src/platform.js',
  './src/plan.js',
  './src/plans.js',
  './src/program.js',
  './src/proprio.js',
  './src/record.js',
  './src/runstate.js',
  './src/scene.js',
  './src/session.js',
  './src/sim.js',
  './src/share.js',
  './src/snapshot.js',
  './src/sound.js',
  './src/store.js',
  './src/tcx.js',
  './src/themes.js',
  './src/tick.js',
  './src/update.js',
  './src/video.js',
  './src/views.js',
  './src/voice.js',
  './src/zone.js',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin)
    e.respondWith(fetch(r, {cache:'no-cache'}).then(res => put(r, res)).catch(() => caches.match(r, {ignoreSearch:true}).then(m => m || caches.match('./'))));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => put(r, res))));
});
