import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { renderHist, sessChart, bindHistory } from '../src/histview.js';
import { ctx, set } from '../src/store.js';
import { weekStart } from '../src/history.js';

const S = [[0, 3, 0, 0], [10, 4, 5, 100], [20, 5, 8, 0], [30, 5, 8, 120]];
const sess = (id, at, o = {}) => ({id, at, name: 'Parcours ' + id, theme: 'foret', done: true, dur: 1800, km: 2.5, climb: 40, kcal: 150, avg: 5, maxS: 5, maxI: 8, steps: 3000, load: 0, hrAvg: 0, hrMax: 0, samples: S, ...o});
const tgt = (sel, id) => ({target: {closest: s => s === sel ? {dataset: {tcx: id, del: id}} : null}});

test('renderHist : historique vide', async () => {
  const e = await setup(); renderHist(); assert.match(e.el('hbody').innerHTML, /Aucune séance pour l'instant/); done();
});
test('renderHist : semaine, graphique hebdomadaire, totaux et séances', async () => {
  const e = await setup(); const wk = weekStart(Date.now());
  ctx.hist = [sess('a', wk + 1000, {load: 5, hrAvg: 110, hrMax: 130, feel: 3}), sess('b', wk - 2 * 864e5, {done: false, theme: 'inconnu', steps: 0}), sess('c', wk - 40 * 864e5)]; renderHist(); assert.match(e.el('hbody').innerHTML, /title="Dur">😤/);
  const h = e.el('hbody').innerHTML; assert.match(h, /Cette semaine · 1 séance</); assert.match(h, /3<\/b><span>séances au total/); assert.match(h, /\(arrêtée\)/);
  assert.match(h, /Cœur moyen <b>110/); assert.match(h, /class="cur"/); assert.equal((h.match(/<details/g) || []).length, 3); assert.match(h, /data-tcx="a"/); done();
});
test('renderHist : plusieurs séances cette semaine', async () => {
  const e = await setup(); const wk = weekStart(Date.now()); ctx.hist = [sess('a', wk + 1000), sess('b', wk + 2000)]; renderHist(); assert.match(e.el('hbody').innerHTML, /2 séances</); done();
});
test('sessChart : trop peu de points, vitesse seule, avec cœur', async () => {
  await setup(); const svg = new El('', 'svg'); svg.innerHTML = 'x'; sessChart(svg, {samples: [[0, 1, 0, 0]]}); assert.equal(svg.innerHTML, ''); sessChart(svg, {});  assert.equal(svg.innerHTML, '');
  sessChart(svg, {samples: [[0, 3, 0, 0], [10, 4, 5, 0]]}); assert.equal(svg.attrs.viewBox, '0 0 340 140'); assert.doesNotMatch(svg.innerHTML, /bpm/); assert.match(svg.innerHTML, /00:10/);
  svg.clientWidth = 400; svg.clientHeight = 200; sessChart(svg, {samples: S}); assert.equal(svg.attrs.viewBox, '0 0 400 200'); assert.match(svg.innerHTML, /120 bpm/); assert.match(svg.innerHTML, /stroke-dasharray/); done();
});
test('objectif hebdomadaire saisi dans l\'historique', async () => {
  const e = await setup(); bindHistory(); const ch = e.el('hgoal').onchange;
  ch({target: {id: 'ggk', value: '12.4'}}); assert.equal(set.goalKm, 12); ch({target: {id: 'ggd', value: 'abc'}}); assert.equal(set.goalDp, ''); ch({target: {id: 'ggk', value: '-3'}}); assert.equal(set.goalKm, '');
  const before = e.el('hgoal').innerHTML; ch({target: {id: 'autre', value: '5'}}); assert.equal(e.el('hgoal').innerHTML, before); done();
});
test('ouverture d\'une séance : dessine son graphique', async () => {
  const e = await setup(); ctx.hist = [sess('a', 1000)]; bindHistory(); const svg = new El('', 'svg');
  const el = {open: true, dataset: {id: 'a'}, querySelector: () => svg}; e.el('hbody').emit('toggle', {target: el}); assert.ok(svg.innerHTML.includes('path'));
  svg.innerHTML = ''; e.el('hbody').emit('toggle', {target: {...el, open: false}}); assert.equal(svg.innerHTML, ''); e.el('hbody').emit('toggle', {target: {...el, dataset: {id: 'zz'}}}); assert.equal(svg.innerHTML, ''); done();
});
test('bouton TCX : télécharge le fichier, ignore une séance inconnue', async () => {
  const e = await setup(); ctx.hist = [sess('a', new Date(2023, 10, 15, 8, 30).getTime())]; bindHistory(); const made = [];
  const cr = e.doc.createElement; e.doc.createElement = t => { const a = cr(t); made.push(a); return a; };
  e.doc.body.append = a => made.push(a); await e.el('hbody').onclick(tgt('button[data-tcx]', 'a')); const a = made.find(x => x.download);
  assert.equal(a.download, 'marche-202311150830.tcx'); await e.el('hbody').onclick(tgt('button[data-tcx]', 'zz')); assert.equal(new Set(made.filter(x => x.download)).size, 1);
  await e.el('hbody').onclick({target: {closest: () => null}}); done();
});
test('bouton Supprimer : confirmation puis suppression, ou refus', async () => {
  const e = await setup(); ctx.hist = [sess('a', 1000), sess('b', 2000)]; bindHistory();
  let p = e.el('hbody').onclick(tgt('button[data-del]', 'a')); await flush(); e.el('dlgno').onclick(); await p; assert.equal(ctx.hist.length, 2);
  p = e.el('hbody').onclick(tgt('button[data-del]', 'a')); await flush(); e.el('dlgok').onclick(); await p; assert.deepEqual(ctx.hist.map(r => r.id), ['b']); assert.match(e.el('hbody').innerHTML, /Parcours b/); done();
});
test('export CSV : en-tête, guillemets doublés, valeurs vides, adresse libérée', async () => {
  const e = await setup(); ctx.hist = [sess('a', 1000, {name: 'Le "grand" tour', done: false, load: 0, hrAvg: 0, hrMax: 0, steps: 0}), sess('b', 2000, {load: 4, hrAvg: 100, hrMax: 120})]; bindHistory();
  const a = new El('', 'a'); e.doc.createElement = () => a; let blob; const cu = URL.createObjectURL, ru = URL.revokeObjectURL, revoked = [];
  URL.createObjectURL = b => { blob = b; return 'blob:x'; }; URL.revokeObjectURL = u => revoked.push(u); e.el('hexp').onclick();
  assert.equal(a.download, 'seances-tapis.csv'); assert.deepEqual(a.calls, [['click']]); assert.deepEqual([...new Uint8Array(await blob.arrayBuffer()).slice(0, 3)], [0xEF, 0xBB, 0xBF]); const lines = (await blob.text()).split('\n');
  assert.equal(lines.length, 3); assert.match(lines[0], /^date;parcours;terminee;duree_s/); assert.match(lines[1], /;"Le ""grand"" tour";0;1800;2.5;40;150;5;5;8;0;;;$/); assert.match(lines[2], /;1;1800;.*;4;100;120;3000$/);
  tick(1500); assert.deepEqual(revoked, ['blob:x']); URL.createObjectURL = cu; URL.revokeObjectURL = ru; done();
});
test('graphique : le tracé du cœur se poursuit sur les points consécutifs', async () => {
  await setup(); const svg = new El('', 'svg'); sessChart(svg, {samples: [[0, 3, 0, 100], [10, 4, 5, 105], [20, 4, 5, 0], [30, 4, 5, 110]]}); assert.match(svg.innerHTML, /stroke-dasharray/); assert.match(svg.innerHTML, /d="M[\d.,]+L[\d.,]+M[\d.,]+"/); done();
});
test('bouton « Supprimer les séances arrêtées » : visible seulement s\'il y en a, confirmation, séances terminées conservées', async () => {
  const e = await setup(); bindHistory(); ctx.hist = [sess('a', 1000), sess('b', 2000, {done: false}), sess('c', 3000, {done: false})]; renderHist();
  assert.equal(e.el('hclean').hidden, false); assert.equal(e.el('hclean').textContent, 'Supprimer les séances arrêtées (2)');
  let p = e.el('hclean').onclick(); await flush(); assert.match(e.el('dlgt').textContent, /Supprimer les 2 séances arrêtées de/); e.el('dlgno').onclick(); await p; assert.equal(ctx.hist.length, 3);
  p = e.el('hclean').onclick(); await flush(); e.el('dlgok').onclick(); await p; assert.deepEqual(ctx.hist.map(r => r.id), ['a']); assert.equal(e.el('hclean').hidden, true);
  ctx.hist.push(sess('d', 4000, {done: false})); renderHist(); p = e.el('hclean').onclick(); await flush(); assert.match(e.el('dlgt').textContent, /Supprimer la séance arrêtée de/); e.el('dlgok').onclick(); await p; assert.equal(ctx.hist.length, 1); done();
});
test('le détail d\'une séance met côte à côte ce qu\'a compté l\'appli et ce qu\'a compté le tapis, s\'il l\'a envoyé', async () => {
  const e = await setup(); ctx.hist = [sess('t', Date.now(), {km: 2.4, kcal: 150, dur: 1860, tap: {km: 2.38, dur: 1852}}), sess('u', Date.now() - 1e5)]; renderHist();
  const h = e.el('hbody').innerHTML; assert.match(h, /<table class="tapcmp"><tr><th><\/th><th>Appli<\/th><th>Tapis<\/th><\/tr><tr><td>Distance<\/td><td>2,4 km<\/td><td>2,4 km<\/td><\/tr><tr><td>Durée<\/td>/);
  assert.doesNotMatch(h, /<td>Calories/); assert.equal(h.match(/tapcmp/g).length, 1); done();
});
test('« Partager » dans le détail d\'une séance : le bilan en image', async () => {
  const e = await setup(); const { CARD } = await import('../src/sharecard.js'); ctx.hist = [sess('p', Date.now())]; renderHist(); bindHistory();
  assert.match(e.el('hbody').innerHTML, /<button data-shr="p">Partager<\/button>/); let n = 0;
  CARD.canvas = () => ({getContext: () => new Proxy({}, {get: (o, k) => k === 'measureText' ? () => ({width: 1}) : k === 'createLinearGradient' ? () => ({addColorStop() {}}) : () => {}}), toBlob: ok => { n++; ok(new Blob([''])); }});
  globalThis.File ||= class { constructor(b, name) { this.name = name; } };
  await e.el('hbody').onclick({target: {closest: q => q === 'button[data-shr]' ? {dataset: {shr: 'p'}} : null}}); assert.equal(n, 1);
  await e.el('hbody').onclick({target: {closest: q => q === 'button[data-shr]' ? {dataset: {shr: 'absente'}} : null}}); assert.equal(n, 1); done();
});
