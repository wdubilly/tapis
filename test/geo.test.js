import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { gpx } from './helpers/xml.js';
import { ELEV, along, at, bearing, cumul, hav, profile, relief, thin } from '../src/geo.js';
import { gpxProg, loadGpx, parseGpx } from '../src/gpx.js';

const north = n => Array.from({length: n}, (_, k) => [45 + k * 0.001, 6, NaN]);   // ~111 m entre deux points
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' ≠ ' + b);

test('distances : un millième de degré de latitude ≈ 111 m, cumul le long du tracé', () => {
  near(hav([45, 6], [45.001, 6]), 111.2, .5); assert.equal(hav([45, 6], [45, 6]), 0);
  const c = cumul(north(4)); assert.equal(c.length, 4); assert.equal(c[0], 0); near(c[3], 333.6, 1); assert.deepEqual(cumul([]), []);
});
test('thin : garde au plus n points, premier et dernier compris', () => {
  const p = north(10); assert.equal(thin(p, 20), p); const t = thin(p, 4); assert.equal(t.length, 4); assert.equal(t[0], p[0]); assert.equal(t[3], p[9]);
  assert.equal(thin(north(1000)).length, 400);
});
test('bearing : nord, est, sud, ouest', () => {
  near(bearing([45, 6], [45.01, 6]), 0, .01); near(bearing([45, 6], [45, 6.01]), 90, .1); near(bearing([45, 6], [44.99, 6]), 180, .01); near(bearing([45, 6], [45, 5.99]), 270, .1);
});
test('at et along : position à m mètres, bornée au tracé ; cap vers l\'avant', () => {
  const p = north(5), c = cumul(p);
  const mid = at(p, c, c[1] / 2); near(mid.p[0], 45.0005, 1e-6); assert.equal(mid.k, 1);
  assert.deepEqual(at(p, c, -50).p, p[0].slice(0, 2)); near(at(p, c, 1e6).p[0], p[4][0], 1e-9); assert.equal(at(p, c, 1e6).k, 4);
  const g = along(p, c, 200); near(g.lat, 45 + 200 / 111195 * 1, 1e-4); assert.equal(g.lon, 6); near(g.brg, 0, .01); assert.equal(g.k, 2);
  const same = [[45, 6], [45, 6]], cs = cumul(same); assert.deepEqual(at(same, cs, 10).p, [45, 6]);   // deux points confondus
});
test('profile : altitudes manquantes complétées, sinon erreur ; tracé allégé pour la carte', () => {
  assert.throws(() => profile(north(5)), /pas d'altitudes/);
  const pts = north(30).map((q, k) => [q[0], q[1], k === 0 || k === 7 ? NaN : 100 + k]), g = profile(pts, 'Col');
  assert.equal(g.name, 'Col'); near(g.dist, 29 * 111.2, 10); assert.ok(g.dp > 20 && g.dp < 30); assert.equal(g.track.length, 30); assert.deepEqual(g.track[1], [45.001, 6]);
  assert.equal(profile([[45, 6, 1], [45.001, 6, 2]]).name, '');
});
test('relief : Open-Meteo par paquets de 100 points ; valeur absente = NaN', async () => {
  await setup(); const urls = [];
  globalThis.fetch = async u => { urls.push(u); const n = new URL(u).searchParams.get('latitude').split(',').length; return {ok: true, json: async () => ({elevation: Array.from({length: n}, (_, i) => i === 3 ? null : 200 + i)})}; };
  const out = await relief(north(150)); assert.equal(urls.length, 2); assert.ok(urls[0].startsWith(ELEV + '?latitude=45.00000,45.00100')); assert.match(urls[0], /&longitude=6\.00000,6\.00000/);
  assert.equal(out.length, 150); assert.equal(out[0][2], 200); assert.ok(Number.isNaN(out[3][2])); assert.equal(out[100][2], 200);
  globalThis.fetch = async () => ({ok: true, json: async () => ({})}); assert.ok(Number.isNaN((await relief(north(2)))[0][2])); done();
});
test('relief : service en erreur ou pas de réseau → message clair', async () => {
  await setup(); globalThis.fetch = async () => ({ok: false}); await assert.rejects(relief(north(3)), /relief introuvable\. Vérifie la connexion internet/);
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); }; await assert.rejects(relief(north(3)), /relief introuvable/);
  globalThis.fetch = async () => ({ok: true, json: async () => { throw new SyntaxError('JSON'); }}); await assert.rejects(relief(north(3)), /relief introuvable/); done();
});
test('relief : trop de demandes (429) → patiente 10 puis 20 s et réessaie, puis message « saturé »', async () => {
  await setup(); let n = 0; globalThis.fetch = async () => (++n < 3 ? {ok: false, status: 429} : {ok: true, status: 200, json: async () => ({elevation: [5, 6]})});
  let out; relief(north(2)).then(o => { out = o; }); await flush(); assert.equal(n, 1); tick(9999); await flush(); assert.equal(n, 1); tick(1); await flush(); assert.equal(n, 2);
  tick(20000); await flush(); await flush(); assert.equal(n, 3); assert.deepEqual(out.map(q => q[2]), [5, 6]);
  globalThis.fetch = async () => ({ok: false, status: 429}); const p = assert.rejects(relief(north(2)), /saturé \(trop de demandes\)\. Réessaie dans une minute/);
  await flush(); tick(10000); await flush(); tick(20000); await flush(); await p; done();
});
test('loadGpx : avec altitudes, aucune requête ; sans altitudes, relief en ligne', async () => {
  await setup(); let n = 0; globalThis.fetch = async u => { n++; const k = new URL(u).searchParams.get('latitude').split(',').length; return {ok: true, json: async () => ({elevation: Array.from({length: k}, (_, i) => 300 + i * 2)})}; };
  const withEle = gpx(north(20).map((q, k) => [q[0], q[1], 100 + k])); assert.deepEqual(await loadGpx(withEle), parseGpx(withEle)); assert.equal(n, 0);
  const g = await loadGpx(gpx(north(20).map(q => [q[0], q[1], undefined]))); assert.equal(n, 1); assert.equal(g.name, 'Tour'); assert.ok(g.dp > 30); done();
});
test('gpxProg : le tracé est gardé pour la carte, sauf s\'il manque', async () => {
  await setup(); const g = parseGpx(gpx(north(40).map((q, k) => [q[0], q[1], 100 + k * 3])));
  assert.deepEqual(gpxProg(g, 4.5, 0, '').route, g.track); assert.equal('route' in gpxProg({...g, track: undefined}, 4.5, 0, ''), false); done();
});
