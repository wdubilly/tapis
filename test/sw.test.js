import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';

// service worker : exécuté dans un faux contexte de worker, une seule fois par processus
const handlers = {}, store = new Map(), log = { skip: 0, claim: 0, added: null, deleted: [], fetched: [] };
const cache = { addAll: async l => { log.added = l; }, put: async (r, v) => { store.set(r.url, v); } };
globalThis.self = { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: () => { log.skip++; }, clients: { claim: () => { log.claim++; } } };
globalThis.location = { origin: 'https://wdubilly.github.io' };
globalThis.caches = { open: async () => cache, keys: async () => ['tapis-v1', 'tapis-v29', 'autre'], delete: async k => { log.deleted.push(k); },
  match: async r => store.get(r === './app.html' ? 'https://wdubilly.github.io/tapis/app.html' : r.url) };
await import('../sw.js');
const req = (url, method = 'GET') => ({ url, method });
const res = (o = {}) => ({ ok: true, type: 'basic', clone() { return { ...this }; }, ...o });
const fire = (type, ev) => { const e = { ...ev, waitUntil: p => { e.p = p; }, respondWith: p => { e.p = p; } }; handlers[type](e); return e; };

test('installation : tous les fichiers de l\'appli sont mis en cache, activation immédiate', async () => {
  await fire('install', {}).p; assert.equal(log.skip, 1); assert.ok(log.added.includes('./src/main.js'));
});
test('la liste du cache contient tous les fichiers du dépôt qui servent à l\'appli, et rien d\'inexistant', () => {
  for (const f of log.added.filter(x => x !== './')) assert.ok(existsSync(f), f + ' absent');
  const src = readdirSync('src').map(f => './src/' + f), views = readdirSync('views').map(f => './views/' + f);
  for (const f of [...src, ...views, ...readdirSync('css').map(f => './css/' + f), './index.html', './app.html']) assert.ok(log.added.includes(f), f + ' manquant dans le cache');
  assert.match(readFileSync('sw.js', 'utf8'), /const C = 'tapis-v\d+'/);
});
test('activation : anciens caches supprimés, pages reprises en main', async () => {
  await fire('activate', {}).p; assert.deepEqual(log.deleted, ['tapis-v1', 'autre']); assert.equal(log.claim, 1);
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
test('polices Google : cache d\'abord, sinon réseau puis mise en cache', async () => {
  const f = req('https://fonts.gstatic.com/x.woff2'); globalThis.fetch = async () => res(); await fire('fetch', { request: f }).p; await Promise.resolve(); assert.ok(store.has(f.url));
  globalThis.fetch = async () => { throw new Error('ne doit pas être appelé'); }; assert.ok(await fire('fetch', { request: f }).p); assert.equal(fire('fetch', { request: req('https://fonts.example.com/x') }).p, undefined);
});
