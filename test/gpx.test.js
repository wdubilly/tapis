import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { gpx } from './helpers/xml.js';
import { parseGpx, gpxProg } from '../src/gpx.js';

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
test('gpxProg : parcours en bosse — échauffement, départ annoncé, sommet, descente, arrivée', async () => {
  await setup(); const g = parseGpx(gpx(track(120, k => k < 60 ? 100 + k * 6 : 100 + (120 - k) * 6))); const p = gpxProg(g, 4.5, 0, '');
  assert.equal(p.name, 'Tour'); assert.equal(p.theme, 'montagne'); assert.equal(p.steps[0].d, 180); assert.match(p.steps[1].say, /^Départ de Tour\. \d+( virgule \d)? kilomètres, et \d+ mètres de dénivelé positif\.$/);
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
  assert.equal(p.name.length, 60); assert.equal(p.theme, 'foret'); assert.match(p.steps[1].say, /raccourcis à/); assert.ok(p.steps.slice(1, -1).reduce((a, s) => a + s.d, 0) <= 10 * 60 + 60);
  assert.equal(gpxProg({...g, name: ''}, 4, 0, '').name, 'Randonnée importée'); done();
});
test('gpxProg : long tracé regroupé en 40 tronçons au plus ; tronçons trop courts fondus', async () => {
  await setup(); const g = parseGpx(gpx(track(900, k => 100 + 30 * Math.sin(k / 3)))); const p = gpxProg(g, 5, 0, ''); assert.ok(p.steps.length <= 44); assert.ok(p.steps.every(s => s.d >= 30)); done();
});
test('gpxProg : un tronçon trop court est fondu dans le précédent', async () => {
  await setup(); const pts = track(300, k => k < 280 ? 100 : 100 + (k - 280) * 3); const p = gpxProg(parseGpx(gpx(pts)), 4.5, 4, 'C'); assert.ok(p.steps.length >= 3); assert.ok(p.steps.every(s => s.d >= 30)); done();
});
