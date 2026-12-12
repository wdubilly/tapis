import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { gpx } from './helpers/xml.js';
import { parseGpx, gpxProg, warm, modernize } from '../src/gpx.js';

// points tous les ~55 m vers le nord, altitude donnée par f(k)
const track = (n, f) => Array.from({length: n}, (_, k) => [45 + k * 0.0005, 6, f(k)]);
const hill = n => track(n, k => k < n / 2 ? 100 + k * 5 : 100 + (n - k) * 5);
test('parseGpx : distance, dénivelé positif, nom du tracé', async () => {
  await setup(); const g = parseGpx(gpx(hill(40))); assert.ok(Math.abs(g.dist - 39 * 55.6) < 20); assert.ok(g.dp > 40 && g.dp < 110); assert.equal(g.name, 'Tour'); assert.ok(g.z.length > 30); done();
});
test('parseGpx : nom dans les métadonnées, ou vide ; points de route (rte) ; altitudes manquantes', async () => {
  await setup();
  assert.equal(parseGpx('<gpx><metadata><name> Méta </name></metadata><rte>' + track(10, k => k).map(([a, o, e]) => `<rtept lat="${a}" lon="${o}"><ele>${e}</ele></rtept>`).join('') + '</rte></gpx>').name, 'Méta');
  assert.equal(parseGpx('<gpx><trk><trkseg>' + track(10, k => k).map(([a, o, e]) => `<trkpt lat="${a}" lon="${o}"><ele>${e}</ele></trkpt>`).join('') + '</trkseg></trk></gpx>').name, '');
  const rte = '<gpx><rte>' + track(10, k => k).map(([a, o, e]) => `<rtept lat="${a}" lon="${o}"><ele>${e}</ele></rtept>`).join('') + '</rte></gpx>'; assert.ok(parseGpx(rte).dist > 400);
  const holes = track(12, k => k).map(([a, o, e], k) => [a, o, k < 3 || k === 6 ? undefined : e]); assert.ok(parseGpx(gpx(holes)).dist > 400); done();
});
test('parseGpx : points sans coordonnées ignorés ; erreurs explicites', async () => {
  await setup(); const bad = '<gpx><trk><trkseg><trkpt lat="x" lon="6"><ele>1</ele></trkpt>' + track(5, k => k).map(([a, o, e]) => `<trkpt lat="${a}" lon="${o}"><ele>${e}</ele></trkpt>`).join('') + '</trkseg></trk></gpx>';
  assert.ok(parseGpx(bad).dist > 100);
  assert.throws(() => parseGpx('<gpx><trk>'), /illisible/); assert.throws(() => parseGpx(gpx([[45, 6, 1]])), /aucun tracé/); assert.throws(() => parseGpx(gpx(track(5, () => undefined))), /pas d'altitudes/); done();
});
test('parseGpx : deux points au même endroit', async () => {
  await setup(); const g = parseGpx(gpx([[45, 6, 10], [45, 6, 12], [45.0005, 6, 11]])); assert.ok(g.dist > 50); assert.ok(g.z.length >= 1); done();
});
test('gpxProg : refuse un tracé trop court', async () => {
  await setup(); assert.throws(() => gpxProg({dist: 100, z: [1, 2, 3, 4], dp: 1, name: ''}, 4), /trop court/); assert.throws(() => gpxProg({dist: 1000, z: [1, 2], dp: 1, name: ''}, 4), /trop court/);
  assert.throws(() => gpxProg(parseGpx(gpx(track(30, k => k))), 4, 0.05), /trop court/); done();
});
test('gpxProg : parcours en bosse — départ sur le sentier en douceur (échauffement), sommet, descente, arrivée', async () => {
  await setup(); const g = parseGpx(gpx(track(120, k => k < 60 ? 100 + k * 6 : 100 + (120 - k) * 6))); const p = gpxProg(g, 4.5, 0, '');
  assert.equal(p.name, 'Tour'); assert.equal(p.theme, 'montagne'); assert.ok(p.wu >= 1); assert.ok(p.steps[0].s <= 3.9); assert.ok(p.steps.slice(0, p.wu).every(s => s.i <= 2));
  assert.match(p.steps[0].say, /^Départ de Tour\. \d+( virgule \d)? kilomètres, et \d+ mètres de dénivelé positif\. Trois minutes en douceur pour t'échauffer/);
  const says = p.steps.map(s => s.say); assert.ok(says.some(s => /passage le plus raide/.test(s))); assert.ok(says.some(s => /point le plus haut/.test(s)));
  assert.match(p.steps.at(-1).say, /^Arrivée/); assert.equal(p.steps.at(-1).d, 180); assert.ok(p.steps.every(s => !('raw' in s) && !('rise' in s))); done();
});
test('gpxProg : descente signalée quand elle ne suit pas directement le sommet', async () => {
  await setup(); const p = gpxProg(parseGpx(gpx(track(90, k => k < 30 ? 100 + k * 6 : k < 45 ? 274 - (k - 29) : k < 55 ? 259 + (k - 44) : 269 - (k - 54) * 6))), 4.5, 0, 'X');
  assert.ok(p.steps.some(s => /ça descend/.test(s.say))); done();
});
test('gpxProg : dernière portion annoncée sur une montée douce', async () => {
  await setup(); const p = gpxProg(parseGpx(gpx(track(120, k => k < 60 ? 100 + k * 0.5 : 130 + (k - 60) * 1.2))), 4.5, 0, 'D');
  assert.equal(p.steps.at(-2).say, 'Dernière portion, l\'arrivée approche.'); done();
});
test('gpxProg : durée plafonnée, nom imposé, thème forêt sur le plat', async () => {
  await setup(); const g = parseGpx(gpx(track(120, k => 100 + (k % 2)))); const p = gpxProg(g, 4, 10, 'A'.repeat(80));
  assert.equal(p.name.length, 60); assert.equal(p.theme, 'foret'); assert.match(p.steps[0].say, /raccourcis à/); assert.ok(p.steps.slice(0, -1).reduce((a, s) => a + s.d, 0) <= 10 * 60 + 120);
  assert.equal(gpxProg({...g, name: ''}, 4, 0, '').name, 'Randonnée importée'); done();
});
test('gpxProg : long tracé regroupé en 40 tronçons au plus ; tronçons trop courts fondus', async () => {
  await setup(); const g = parseGpx(gpx(track(900, k => 100 + 30 * Math.sin(k / 3)))); const p = gpxProg(g, 5, 0, ''); assert.ok(p.steps.length <= 44); assert.ok(p.steps.every(s => s.d >= 30)); done();
});
test('gpxProg : un tronçon trop court est fondu dans le précédent', async () => {
  await setup(); const pts = track(300, k => k < 280 ? 100 : 100 + (k - 280) * 3); const p = gpxProg(parseGpx(gpx(pts)), 4.5, 4, 'C'); assert.ok(p.steps.length >= 3); assert.ok(p.steps.every(s => s.d >= 30)); done();
});
test('warm : 3 premières minutes du tracé en douceur (pente 2 % au plus), même distance ; étape coupée à 3 minutes', () => {
  const [s, n] = warm([{d: 120, s: 4.5, i: 5, say: 'a'}, {d: 120, s: 4.5, i: 1, say: 'b'}, {d: 60, s: 3, i: 8, say: 'c'}], 3.9);
  assert.equal(n, 2); assert.deepEqual(s.map(x => [x.d, x.s, x.i, x.say]), [[150, 3.9, 2, 'a'], [60, 3.9, 1, 'b'], [60, 4.5, 1, ''], [60, 3, 8, 'c']]);
  assert.deepEqual(warm([{d: 30, s: 3, i: 0}], 3.9)[0], [{d: 30, s: 3, i: 0}]);   // déjà plus lent : vitesse gardée
});
test('modernize : ancienne randonnée (3 minutes sur place) convertie une fois ; autres parcours inchangés', () => {
  const old = {route: [[0, 0]], steps: [{d: 180, s: 3.9, i: 0, say: 'w'}, {d: 300, s: 4.5, i: 3, say: 'go'}, {d: 180, s: 3.7, i: 0, say: 'fin'}]};
  assert.equal(modernize(old), true); assert.equal(old.wu, 1); assert.deepEqual(old.steps.map(x => [x.d, x.s, x.i, x.say]), [[210, 3.9, 2, 'go'], [120, 4.5, 3, ''], [180, 3.7, 0, 'fin']]);
  assert.equal(modernize(old), false); assert.equal(modernize({steps: [{}, {}, {}]}), false); assert.equal(modernize({route: [], steps: [{}, {}]}), false);
});
