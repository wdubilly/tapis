import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_V } from '../src/config.js';
import { readdirSync, existsSync, readFileSync } from 'node:fs';

// service worker : exécuté dans un faux contexte de worker, une seule fois par processus
const handlers = {}, store = new Map(), log = { skip: 0, claim: 0, added: null, deleted: [], fetched: [] };
const cache = { addAll: async l => { if (log.added) log.kept = l; else log.added = l; }, keys: async () => [{url: 'https://wdubilly.github.io/tapis/src/main.js'}, {url: 'https://wdubilly.github.io/tapis/src/lang/de.js'}], put: async (r, v) => { store.set(r.url, v); } };
globalThis.self = { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: () => { log.skip++; }, clients: { claim: () => { log.claim++; }, matchAll: async o => { log.matchOpt = o; return [{ postMessage: m => { log.posted = m; } }]; } } };
globalThis.location = { origin: 'https://wdubilly.github.io' };
// rangements gardés d'une version à l'autre (musiques, carte) : un faux par nom
const named = {}, mk = () => { const m = new Map(); return { m, match: async u => m.get(u)?.clone(), put: async (u, v) => { m.set(u, v); }, keys: async () => [...m.keys()], delete: async k => m.delete(k) }; };
globalThis.caches = { open: async n => /^tapis-v\d/.test(n) ? cache : (named[n] ||= mk()), keys: async () => ['tapis-v2', 'tapis-v' + APP_V, 'tapis-musique', 'tapis-carte', 'tapis-ville', 'autre'], delete: async k => { log.deleted.push(k); },
  match: async r => store.get(r === './app.html' ? 'https://wdubilly.github.io/tapis/app.html' : r.url) };
await import('../sw.js');
const req = (url, method = 'GET') => ({ url, method });
const res = (o = {}) => ({ ok: true, type: 'basic', clone() { return { ...this }; }, ...o });
const fire = (type, ev) => { const e = { ...ev, waitUntil: p => { e.p = p; }, respondWith: p => { e.p = p; } }; handlers[type](e); return e; };

test('installation : tous les fichiers de l\'appli sont mis en cache, activation immédiate', async () => {
  await fire('install', {}).p; assert.equal(log.skip, 1); assert.ok(log.added.includes('./src/main.js'));
  assert.deepEqual(log.kept, ['https://wdubilly.github.io/tapis/src/lang/de.js'], 'langue des versions d\'avant : gardée hors ligne');
  await Promise.resolve(); assert.deepEqual(log.matchOpt, { includeUncontrolled: true }); assert.deepEqual(log.posted, { maj: APP_V });   // le numéro aux pages ouvertes (bandeau de mise à jour)
});
test('la liste du cache contient tous les fichiers du dépôt qui servent à l\'appli, et rien d\'inexistant', () => {
  for (const f of log.added.filter(x => x !== './')) assert.ok(existsSync(f), f + ' absent');
  const src = readdirSync('src', {recursive: true}).filter(f => f.endsWith('.js')).map(f => './src/' + f), views = readdirSync('views').map(f => './views/' + f);
  for (const f of [...src, ...views, ...readdirSync('css').map(f => './css/' + f), './index.html', './app.html', ...readdirSync('fonts').filter(f => f.endsWith('.woff2')).map(f => './fonts/' + f)]) assert.ok(log.added.includes(f), f + ' manquant dans le cache');
  assert.ok(readFileSync('sw.js', 'utf8').includes("const C = 'tapis-v" + APP_V + "';"));   // version affichée = version du cache
});
test('activation : anciens caches supprimés, pages reprises en main', async () => {
  await fire('activate', {}).p; assert.deepEqual(log.deleted, ['tapis-v2', 'autre']); assert.equal(log.claim, 1);
});
test('requêtes autres que GET ignorées, ainsi que les sites tiers', () => {
  assert.equal(fire('fetch', { request: req('https://wdubilly.github.io/tapis/', 'POST') }).p, undefined); assert.equal(fire('fetch', { request: req('https://www.youtube.com/x') }).p, undefined);
});
test('page de l\'appli : réseau d\'abord, copie en cache si la réponse est bonne ou opaque', async () => {
  const r = req('https://wdubilly.github.io/tapis/a.js'); let opt; globalThis.fetch = async (_, o) => { opt = o; return res(); }; await fire('fetch', { request: r }).p; await Promise.resolve(); assert.ok(store.has(r.url)); assert.deepEqual(opt, { cache: 'no-cache' });
  const o = req('https://wdubilly.github.io/tapis/b.js'); globalThis.fetch = async () => res({ ok: false, type: 'opaque' }); await fire('fetch', { request: o }).p; await Promise.resolve(); assert.ok(store.has(o.url));
  const bad = req('https://wdubilly.github.io/tapis/c.js'); globalThis.fetch = async () => res({ ok: false }); await fire('fetch', { request: bad }).p; await Promise.resolve(); assert.equal(store.has(bad.url), false);
});
test('hors ligne : copie en cache, ou l\'appli à défaut', async () => {
  globalThis.fetch = async () => { throw new Error('hors ligne'); }; const hit = await fire('fetch', { request: req('https://wdubilly.github.io/tapis/a.js') }).p; assert.ok(hit);
  store.set('https://wdubilly.github.io/tapis/app.html', 'accueil'); assert.equal(await fire('fetch', { request: req('https://wdubilly.github.io/tapis/inconnu.js') }).p, 'accueil');
});

// musiques de Treadtrek et carte : gardées, plus rien n'est téléchargé ensuite
const R = (url, range) => new Request(url, range ? {headers: {range}} : {});
const net = (body, o = {}) => { const calls = []; globalThis.fetch = async x => { calls.push(x); return new Response(body, o); }; return calls; };
const txt = async p => (await p).text();
test('musique : téléchargée une fois en entier puis gardée ; morceaux demandés (Range) découpés dans le fichier gardé', async () => {
  const u = 'https://wdubilly.github.io/tapis/music/a.mp3'; let calls = net('abcdef', {headers: {'Content-Type': 'audio/x'}});
  assert.equal(await txt(fire('fetch', { request: R(u) }).p), 'abcdef'); assert.ok(calls[0] instanceof Request); assert.ok(named['tapis-musique'].m.has(u));
  calls = net('zz'); const p = await fire('fetch', { request: R(u, 'bytes=2-') }).p; assert.equal(calls.length, 0);
  assert.equal(p.status, 206); assert.equal(await p.text(), 'cdef'); assert.equal(p.headers.get('Content-Range'), 'bytes 2-5/6'); assert.equal(p.headers.get('Content-Type'), 'audio/x');
  assert.equal(await txt(fire('fetch', { request: R(u, 'bytes=1-2') }).p), 'bc'); assert.equal(await txt(fire('fetch', { request: R(u, 'bytes=0-99') }).p), 'abcdef');
  assert.equal(await txt(fire('fetch', { request: R(u, 'items=1') }).p), 'abcdef');   // demande inconnue : fichier entier
});
test('musique pas encore gardée, demandée par morceau : fichier complet téléchargé (sans Range), type audio par défaut', async () => {
  const u = 'https://wdubilly.github.io/tapis/music/b.mp3'; const calls = net(new Blob(['0123']));
  const p = await fire('fetch', { request: R(u, 'bytes=1-') }).p; assert.equal(calls[0], u); assert.equal(p.status, 206); assert.equal(await p.text(), '123');
  assert.match(p.headers.get('Content-Type'), /audio|octet/);
});
test('réponse en erreur : rendue telle quelle, pas gardée', async () => {
  const u = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/1/1/1.png'; net('non', {status: 404});
  assert.equal((await fire('fetch', { request: R(u) }).p).status, 404); assert.equal(named['tapis-carte']?.m.has(u) ?? false, false);
});
test('carte (relief, photos satellite, bibliothèque) : gardée, au plus 600 éléments, les plus anciens partent', async () => {
  net('t'); for (let i = 0; i < 601; i++) await fire('fetch', { request: R('https://server.arcgisonline.com/tile/' + i) }).p;
  const m = named['tapis-carte'].m; assert.equal(m.size, 600); assert.equal(m.has('https://server.arcgisonline.com/tile/0'), false); assert.ok(m.has('https://server.arcgisonline.com/tile/600'));
  await fire('fetch', { request: R('https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js') }).p; assert.ok(m.has('https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js'));
});

// morceaux de la ville 3D : leur nom porte l'empreinte du contenu, ils sont gardés d'une version à l'autre et jamais retéléchargés
test('ville 3D : un morceau est téléchargé une fois puis gardé (rangement à part) ; sa nouvelle version remplace l\'ancienne ; au plus 400', async () => {
  const u = 'https://wdubilly.github.io/tapis/ville/js/morceaux/manhattan-ABCD1234.js'; let calls = net('export default 1');
  assert.equal(await txt(fire('fetch', { request: R(u) }).p), 'export default 1'); assert.equal(calls.length, 1); assert.ok(named['tapis-ville'].m.has(u));
  calls = net('autre'); assert.equal(await txt(fire('fetch', { request: R(u) }).p), 'export default 1'); assert.equal(calls.length, 0);
  const M = 'https://wdubilly.github.io/tapis/ville/js/morceaux/', v2 = M + 'manhattan-WXYZ9876.js', loop = M + 'manhattan-boucle-QQQQ1111.js';
  net('x'); await fire('fetch', { request: R(loop) }).p; await fire('fetch', { request: R(M + 'chunk-GMZTETW6.js') }).p; await fire('fetch', { request: R(v2) }).p;
  assert.equal(named['tapis-ville'].m.has(u), false, 'ancienne Manhattan retirée'); assert.ok(named['tapis-ville'].m.has(v2)); assert.ok(named['tapis-ville'].m.has(loop), 'sa boucle reste');
  for (let i = 0; i < 400; i++) await fire('fetch', { request: R(M + 'c' + i + '.js') }).p;
  assert.equal(named['tapis-ville'].m.size, 400); assert.equal(named['tapis-ville'].m.has(loop), false, 'au-delà de 400, les plus anciens partent');
});
test('ville 3D : le moteur lui-même (walk.js, sans empreinte) reste revérifié à chaque fois, comme le reste de l\'appli', async () => {
  let opt; globalThis.fetch = async (_, o) => { opt = o; return res(); };
  await fire('fetch', { request: req('https://wdubilly.github.io/tapis/ville/js/walk.js') }).p; assert.deepEqual(opt, { cache: 'no-cache' });
});
