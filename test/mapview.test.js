import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { MAP_LOCALE, Mp, Pv, SAT, WALK_PITCH, WALK_UP_M, loadLib, miniMap, mapStyle, progress } from '../src/mapview.js';
import { set } from '../src/store.js';
import { DEM } from '../src/terrain.js';
import { Vd } from '../src/video.js';
import { run } from '../src/runstate.js';

// faux MapLibre : enregistre les appels de la carte
class FakeMap {
  constructor(o) { this.o = o; this.on_ = {}; this.calls = []; this.src = {}; FakeMap.last = this; }
  on(t, f) { this.on_[t] = f; } addControl(c, pos) { this.calls.push(['ctl', c.o, pos]); }
  addSource(id, s) { this.src[id] = {...s, setData(d) { this.data = d; }}; } addLayer(l) { this.calls.push(['layer', l.id]); }
  queryTerrainElevation(c) { return this.noTerrain ? null : 100; } calculateCameraOptionsFromCameraLngLatAltRotation(cam, alt, bearing, pitch) { this.cam = [cam, alt]; return {center: cam, zoom: 18, bearing, pitch, elevation: alt}; }
  getSource(id) { return this.src[id]; } easeTo(o) { this.calls.push(['ease', o]); } fitBounds(b, o) { this.calls.push(['fit', b, o]); } remove() { this.removed = true; }
}
class Marker { constructor(o) { this.o = o; } setLngLat(p) { this.at = p; return this; } addTo(m) { this.map = m; return this; } }
const GL = {Map: FakeMap, Marker, AttributionControl: class { constructor(o) { this.o = o; } }};
const route = [[45, 6], [45.001, 6], [45.002, 6], [45.003, 6]];
const prog = (o = {}) => ({id: 'r', name: 'Rando', theme: 'foret', route, steps: [{d: 60, s: 3, i: 0}, {d: 100, s: 4, i: 2}, {d: 100, s: 4, i: 4}, {d: 60, s: 3, i: 0}], ...o});

test('loadLib : script et feuille de style chargés à la demande, nouvel essai après une erreur', async () => {
  const e = await setup(); delete globalThis.maplibregl; const a = loadLib(); assert.equal(loadLib(), a);
  const [[, css], [, js]] = e.doc.head.calls; assert.equal(css.rel, 'stylesheet'); assert.match(css.href, /maplibre-gl@5\.\d+\.\d+\/dist\/maplibre-gl\.css$/); assert.match(css.integrity, /^sha384-/); assert.match(js.integrity, /^sha384-/); assert.equal(js.crossOrigin, 'anonymous'); assert.match(js.src, /maplibre-gl\.js$/);
  js.onerror(); await assert.rejects(a, /carte indisponible/); const b = loadLib(); assert.notEqual(b, a);
  globalThis.maplibregl = GL; e.doc.head.calls.at(-1)[1].onload(); assert.equal(await b, GL); assert.equal(await loadLib(), GL); done();
});
test('carte introuvable (hors ligne) : retour à l\'illustration, sauf si une vidéo occupe le cadre', async () => {
  const e = await setup(); delete globalThis.maplibregl; e.el('vid').hidden = e.el('ytbox').hidden = true; Mp.load(prog()); assert.equal(e.el('mapbox').hidden, false); e.doc.head.calls.at(-1)[1].onerror(); await flush();
  assert.equal(Mp.p, null); assert.equal(e.el('mapbox').hidden, true); assert.equal(e.el('vwrap').hidden, true); assert.equal(e.el('scnWrap').hidden, false);
  e.el('vwrap').hidden = false; e.el('vid').hidden = false; Mp.fail(); assert.equal(e.el('vwrap').hidden, false); e.el('vid').hidden = true; e.el('ytbox').hidden = false; Mp.fail(); assert.equal(e.el('vwrap').hidden, false);
  Mp.load(prog({id: 'x'})); Mp.load(null); e.doc.head.calls.at(-1)[1].onerror(); await flush(); assert.equal(Mp.p, null); globalThis.maplibregl = GL; done();
});
test('style : satellite, relief 3D, ombrage et ciel', () => {
  const s = mapStyle(); assert.equal(s.sources.sat.tiles[0], SAT); assert.equal(s.sources.dem.tiles[0], DEM); assert.equal(s.sources.dem.encoding, 'terrarium');
  assert.equal(s.terrain.source, 'dem'); assert.notEqual(s.sources.hs, s.sources.dem); assert.deepEqual(s.layers.map(l => l.id), ['sat', 'hs']); assert.ok(s.sky['sky-color']); assert.match(s.sources.sat.attribution, /Esri/);
});
test('progress : échauffement et retour au calme sur place, étapes pondérées par la vitesse', () => {
  const p = prog(); assert.equal(progress(p, 0), 0); assert.equal(progress(p, 60), 0); assert.equal(progress(p, 110), .25); assert.equal(progress(p, 160), .5); assert.equal(progress(p, 300), 1);
  const w = {...p, wu: 1}; assert.equal(progress(w, 0), 0); assert.ok(progress(w, 60) > 0); assert.equal(progress(w, 300), 1);   // échauffement sur le sentier
  assert.equal(progress({steps: [{d: 100, s: 2}, {d: 100, s: 6}]}, 100), .25); assert.equal(progress({steps: [{d: 60, s: 0}]}, 30), 0);
});
test('load : carte créée une fois, ancienne carte retirée, pas de carte sans tracé', async () => {
  const e = await setup(); globalThis.maplibregl = GL; const p = prog(); Mp.load(p); Mp.load(p); await flush(); const m = FakeMap.last;
  assert.equal(m.o.container, e.el('mapbox')); assert.deepEqual(m.o.center, [6, 45]); assert.equal(m.o.attributionControl, false); assert.deepEqual(m.calls[0], ['ctl', {compact: true}, 'top-right']);
  assert.equal(Mp.pin.o.element.className, 'mpin'); assert.deepEqual(Mp.pin.at, [6, 45]); assert.equal(Mp.pin.map, m);
  Mp.load({...p, route: [[45, 6]]}); assert.equal(m.removed, true); assert.equal(Mp.p, null); assert.equal(e.el('mapbox').hidden, true); Mp.load({}); Mp.load(undefined);
  Mp.load(p); Mp.load(prog({id: 'autre'})); await flush(); assert.equal(Mp.p.id, 'autre'); assert.notEqual(FakeMap.last, m); done();
});
test('chargement de la carte : tracé, partie parcourue, vue d\'ensemble', async () => {
  const e = await setup(); globalThis.maplibregl = GL; Mp.load(prog()); await flush(); const m = FakeMap.last; Mp.sync(prog(), 100); assert.equal(m.calls.length, 1);
  const at = {classList: {remove: c => { at.gone = c; }}}; e.el('mapbox').one['.maplibregl-compact-show'] = at;
  m.on_.load(); assert.equal(at.gone, 'maplibregl-compact-show');   // mention des sources repliée assert.equal(Mp.ready, true); assert.deepEqual(m.calls.filter(c => c[0] === 'layer').map(c => c[1]), ['glow', 'trk', 'done']);
  assert.deepEqual(m.src.trk.data.geometry.coordinates[3], [6, 45.003]); assert.equal(m.src.done.data.geometry.coordinates.length, 2);
  assert.deepEqual(m.calls.at(-1), ['fit', [[6, 45], [6, 45.003]], {padding: 40, duration: 0}]); done();
});
test('sync : le point avance, la caméra suit, sauf juste après un glissé ; vue d\'ensemble avant le départ', async () => {
  await setup(); globalThis.maplibregl = GL; const p = prog(); Mp.load(p); await flush(); const m = FakeMap.last; m.on_.load(); m.calls = [];
  Mp.sync(p, null); assert.equal(m.calls.length, 0); Mp.sync({...p, id: 'autre'}, 50); assert.equal(m.calls.length, 0);
  const copy = JSON.parse(JSON.stringify(p)); Mp.sync(copy, 160); assert.ok(Math.abs(Mp.pin.at[1] - 45.0015) < 1e-6); assert.equal(m.src.done.data.geometry.coordinates.length, 3);
  const [, o] = m.calls.at(-1); assert.equal(o.pitch, 62); assert.equal(o.zoom, 16); assert.ok(o.bearing < 1 || o.bearing > 359); assert.equal(o.easing(.3), .3);
  m.on_.dragstart(); m.calls = []; Mp.sync(p, 200); assert.equal(m.calls.length, 0); tick(9000); Mp.sync(p, 200); assert.equal(m.calls[0][0], 'ease');
  Mp.sync(p, null); assert.equal(m.calls.at(-1)[0], 'fit'); assert.equal(Mp.at, null); done();
});
test('cadre vidéo : la carte remplace l\'illustration, plein écran et infos en surimpression', async () => {
  const e = await setup(); globalThis.maplibregl = GL; const p = prog(); Vd.load(p); assert.equal(e.el('vwrap').hidden, false); assert.equal(e.el('scnWrap').hidden, true); assert.equal(Mp.p, p);
  Vd.theater(true); assert.equal(e.el('vwrap').classList.contains('theater'), true); run.on = true; Vd.hud(p, 70, 320, 1); assert.match(e.el('hud').innerHTML, /étape 2\/4/); assert.equal(e.el('vsnd').hidden, true); run.on = false;
  e.doc.fullscreenElement = e.el('vwrap'); Vd.theater(false); Vd.load({...p, video: 'absente'}); assert.equal(Mp.p.video, 'absente');   // vidéo introuvable : la carte reste
  Vd.cur = null; Vd.load({id: 'n', steps: p.steps}); assert.equal(Mp.p, null); assert.equal(e.el('vwrap').hidden, true); done();
});
test('aperçu à l\'import : tracé en relief cadré, ancienne carte retirée, carte en retard ignorée', async () => {
  const e = await setup(); globalThis.maplibregl = GL; Pv.show(route); assert.equal(e.el('gpxmap').hidden, false); await flush(); const m = FakeMap.last;
  assert.equal(m.o.container, e.el('gpxmap')); assert.equal(m.o.pitch, 50); assert.deepEqual(m.o.attributionControl, {compact: true});
  m.on_.load(); assert.deepEqual(m.calls.filter(c => c[0] === 'layer').map(c => c[1]), ['glow', 'trk', 'done']); assert.equal(m.calls.at(-1)[0], 'fit');
  Pv.show(route); assert.equal(m.removed, true); Pv.hide(); await flush(); assert.equal(Pv.map, null); assert.equal(e.el('gpxmap').hidden, true); Pv.hide(); done();
});
test('aperçu hors ligne : la zone de carte disparaît, sauf si un autre aperçu a été demandé entre-temps', async () => {
  const e = await setup(); delete globalThis.maplibregl; Pv.show(route); e.doc.head.calls.at(-1)[1].onerror(); await flush(); assert.equal(e.el('gpxmap').hidden, true);
  Pv.show(route); Pv.n++; e.el('gpxmap').hidden = false; e.doc.head.calls.at(-1)[1].onerror(); await flush(); assert.equal(e.el('gpxmap').hidden, false); globalThis.maplibregl = GL; done();
});
test('vue de marche : bouton sur la carte, retenu ; caméra derrière le marcheur et au-dessus du relief, sans altitude de centre', async () => {
  const e = await setup(); globalThis.maplibregl = GL; set.mapWalk = false; Mp.load(prog()); await flush(); const m = FakeMap.last; m.on_.load();
  const b = e.el('mapbox').calls.find(c => c[0] === 'append')[1]; assert.equal(b.textContent, 'Vue de marche');
  b.onclick(); assert.equal(set.mapWalk, true); assert.equal(b.textContent, 'Vue du dessus'); assert.equal(Mp.free, 0); assert.equal(e.el('vwrap').classList.contains('walkview'), true);
  assert.equal(e.el('cmap').hidden, false); assert.equal(e.el('cset').hidden, true); assert.match(e.el('cmapp').attrs.d, /^M[\d.]+ [\d.]+L/); assert.deepEqual(e.el('cmap').calls.at(-1), ['append', b]);   // petite carte du tracé, bouton dessous
  m.calls = []; Mp.sync(prog(), 160); const o = m.calls.at(-1)[1]; assert.ok(+e.el('cmapd').attrs.cy < 92 && +e.el('cmapd').attrs.cy > 8); assert.ok(parseFloat(e.el('cmapw').style.strokeDasharray) > 0);
  assert.equal(o.pitch, WALK_PITCH); assert.equal(o.easing(0.4), 0.4); assert.equal(o.zoom, 18); assert.equal(o.elevation, undefined); assert.equal(m.cam[1], 100 + WALK_UP_M);
  assert.ok(m.cam[0][1] < Mp.pin.at[1]);   // au sud du marcheur, qui marche vers le nord : la caméra est derrière lui
  m.noTerrain = true; Mp.sync(prog(), 170); assert.equal(m.cam[1], WALK_UP_M);   // relief pas encore chargé : hauteur depuis zéro
  b.onclick(); assert.equal(set.mapWalk, false); assert.equal(b.textContent, 'Vue de marche'); assert.equal(e.el('vwrap').classList.contains('walkview'), false); assert.equal(e.el('cmap').hidden, true); assert.equal(e.el('cset').hidden, false);
  set.mapWalk = true; b.onclick(); Mp.load(null); assert.equal(e.el('vwrap').classList.contains('walkview'), false); set.mapWalk = false; done();   // carte fermée : plus de marque
});
test('petite carte du tracé : nord en haut, tracé centré dans le carré, rien de plat à zéro', () => {
  const mm = miniMap([[45, 6], [45.01, 6], [45.01, 6.01]]);
  const a = mm.at(45, 6), b = mm.at(45.01, 6), c = mm.at(45.01, 6.01);
  assert.ok(b.y < a.y); assert.ok(c.x > b.x); assert.ok(Math.abs(a.y - 92) < 0.1 && Math.abs(b.y - 8) < 0.1);
  assert.match(mm.d, /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+L/);
  const one = miniMap([[45, 6], [45, 6]]); assert.equal(one.at(45, 6).x, 50);   // tracé d'un seul point : au centre
});
test('nom accessible de la carte : « Carte » en français, pour la carte de séance comme pour l\'aperçu du tracé', async () => {
  const e = await setup(); globalThis.maplibregl = GL; assert.deepEqual(MAP_LOCALE(), {'Map.Title': 'Carte'});
  Mp.load(prog()); await flush(); assert.deepEqual(FakeMap.last.o.locale, {'Map.Title': 'Carte'});
  Pv.show(route); await flush(); assert.deepEqual(FakeMap.last.o.locale, {'Map.Title': 'Carte'}); Pv.hide(); done();
});
