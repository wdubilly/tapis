// Mode hors ligne : l'appli est servie depuis le cache si le réseau manque.
// Pages de l'appli : réseau d'abord, toujours revalidé (jamais de mélange ancien/nouveau avec le cache HTTP), cache en secours.
// Polices Google : cache d'abord. YouTube et le reste : jamais mis en cache.
const C = 'tapis-v2.0.0';   // = APP_V de src/config.js (vérifié par un test)
const SHELL = [
  './',
  './index.html',
  './app.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './css/fonts.css',
  './css/themes.css',
  './fonts/inter.woff2',
  './fonts/space-grotesk.woff2',
  './fonts/bricolage-grotesque.woff2',
  './fonts/fraunces.woff2',
  './css/app.css',
  './css/run.css',
  './css/hist.css',
  './css/media.css',
  './css/site.css',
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
  './src/bind-gpx.js',
  './src/bind-media.js',
  './src/bind-profile.js',
  './src/bind-run.js',
  './ville/data/villes.json',
  './src/bind-city.js', './src/pace.js', './src/diag.js', './src/bind-diag.js', './src/limits.js', './src/modes.js',
  './src/bind-voice.js',
  './src/bpm.js',
  './src/cityview.js',
  './src/config.js',
  './src/connection.js',
  './src/control.js',
  './src/countdown.js',
  './src/courses.js',
  './src/dialog.js',
  './src/display.js',
  './src/dom.js',
  './src/editor.js',
  './src/energy.js',
  './src/entry.js',
  './src/format.js',
  './src/ftms.js',
  './src/families.js',
  './src/walkingpad.js',
  './src/walkingpad-r2.js',
  './src/domyos.js',
  './src/sole.js',
  './src/drivers.js',
  './src/lifespan.js',
  './src/pafers.js',
  './src/thanks.js',
  './src/generator.js',
  './src/geo.js',
  './src/gpx.js',
  './src/history.js',
  './src/histview.js',
  './src/hrsensor.js',
  './src/i18n.js',
  './src/lang/en-app.js',
  './src/lang/en-content.js',
  './src/lang/en-views.js',
  './src/lang/en-views2.js',
  './src/lang/en.js',
  './src/live.js',
  './src/log.js',
  './src/main.js',
  './src/mapview.js',
  './src/mediadb.js',
  './src/mediaview.js',
  './src/music.js',
  './src/nav.js',
  './src/news.js',
  './src/orient.js',
  './src/plan.js',
  './src/plans.js',
  './src/platform.js',
  './src/program.js',
  './src/proprio.js',
  './src/record.js',
  './src/resume.js',
  './src/regnav.js',
  './src/musicpanel.js',
  './src/playlists.js',
  './src/router.js',
  './src/sample-shapes.js',
  './src/samples.js',
  './src/shape.js',
  './src/runstate.js',
  './src/scene.js',
  './src/session.js',
  './src/share.js',
  './src/sim.js',
  './src/snapshot.js',
  './src/sound.js',
  './src/store.js',
  './src/tcx.js',
  './src/terrain.js',
  './src/themes.js',
  './src/tick.js',
  './src/transition.js',
  './src/units.js',
  './src/update.js',
  './src/video.js',
  './src/views.js',
  './src/villes.js',
  './src/voice.js',
  './src/welcome.js',
  './src/who.js',
  './src/zone.js',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
// gardés d'une version à l'autre (sobriété) : musiques de Treadtrek, et carte des randonnées (relief, photos satellite, bibliothèque)
const MUS = 'tapis-musique', MAP = 'tapis-carte', MAPMAX = 600, MAPHOSTS = ['s3.amazonaws.com', 'server.arcgisonline.com', 'unpkg.com'];
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![C, MUS, MAP].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// lecture audio : le navigateur demande des morceaux du fichier (Range) ; on les découpe dans le fichier complet gardé
const part = async (r, res) => { const m = /bytes=(\d+)-(\d*)/.exec(r.headers.get('range') || ''); if (!m) return res;
  const b = await res.blob(), a = +m[1], z = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  return new Response(b.slice(a, z + 1), {status: 206, headers: {'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes'}}); };
// déjà gardé : rien n'est téléchargé ; sinon le fichier complet est téléchargé une fois puis gardé (carte : les plus anciens partent au-delà de MAPMAX)
const keep = async (name, r, max = Infinity) => { const c = await caches.open(name), hit = await c.match(r.url); if (hit) return part(r, hit);
  const res = await fetch(r.headers.get('range') ? r.url : r); if (!res.ok) return res;
  await c.put(r.url, res.clone()); const ks = await c.keys(); await Promise.all(ks.slice(0, Math.max(0, ks.length - max)).map(k => c.delete(k)));
  return part(r, res); };
const put = (req, res) => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.includes('/music/')) e.respondWith(keep(MUS, r));
  else if (MAPHOSTS.includes(u.host)) e.respondWith(keep(MAP, r, MAPMAX));
  else if (u.origin === location.origin)
    e.respondWith(fetch(r, {cache:'no-cache'}).then(res => put(r, res)).catch(() => caches.match(r, {ignoreSearch:true}).then(m => m || caches.match('./app.html'))));
});
