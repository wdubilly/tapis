import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { renderList } from '../src/editor.js';
import { Ct } from '../src/cityview.js';
import { Vd } from '../src/video.js';
import { run } from '../src/runstate.js';
import { ctx, set } from '../src/store.js';
import { GOALS, thumb, goalHint, goalName, minsFor, plannedKm, refit, setGoal, stepsForMin, villeProg } from '../src/villes.js';

const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; e.el('psel').onchange = () => {}; return e; };
const mins = p => p.steps.reduce((a, s) => a + s.d, 0) / 60;

test('durée choisie : une boucle par défaut, sinon des minutes ou un nombre de pas, au choix sur la carte de la ville', async () => {
  const e = await init(); ctx.hist = [{at: 1, city: 'porto'}, {at: 1, city: 'rome'}]; e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderList(); const h = e.el('pvils').innerHTML;
  assert.match(h, /^<div class="vgoal"><label id="cgoal-l">Durée de la promenade<\/label><div class="chips" id="cgoal"/);
  assert.equal((h.match(/id="cgoal"/g) || []).length, 1);   // une seule durée pour toute la liste
  const g = e.el('cgoal').innerHTML; assert.match(g, /^<button type="button" class="chip" data-v="" aria-pressed="true">Une boucle<\/button><button[^>]*data-v="m20"[^>]*>20 min</); assert.match(g, /data-v="p8000" aria-pressed="false">👣 8\s000 pas</); assert.equal(GOALS[0], '');
  assert.equal(goalName('m90'), '1 h 30'); assert.equal(goalHint('', 4.8), '');
  assert.match(goalHint('m20', 4.8), /^Un morceau de la boucle : environ 1,\d km$/); assert.match(goalHint('m90', 1.5), /^Environ 4,\d tours de la boucle$/);
  e.el('cgoal').onchange({target: {value: 'm20'}}); assert.equal(set.cityGoal, 'm20'); assert.match(e.el('cgi-porto').textContent, /^Un morceau/); assert.match(e.el('cgi-rome').textContent, /^Un morceau/);
  renderList(); assert.match(e.el('cgoal').innerHTML, /data-v="m20" aria-pressed="true"/); delete set.cityGoal; ctx.hist = []; done();
});
test('durée en minutes : échauffement, cycles, un reste tranquille, retour au calme, à la minute près', async () => {
  await init();
  for (const m of [20, 30, 45, 60, 90]) assert.equal(mins({steps: stepsForMin(m)}), m);
  assert.equal(stepsForMin(30).length, 2 + 2 * 4 + 1); assert.equal(stepsForMin(31).length, 2 + 2 * 5);   // 31 min : cinq cycles, sans reste
  done();
});
test('durée en pas : la séance finit au compte, sa durée vient de la cadence (taille comprise)', async () => {
  await init(); set.height = 176; set.sex = 'h';
  const m = minsFor(8000); assert.equal(m % 5, 0); assert.ok(m >= 70 && m <= 100, String(m)); assert.equal(minsFor(500), 20);
  const p = villeProg('rome', 'p8000'); assert.equal(p.goal, 'p8000'); assert.equal(p.stopSteps, 8000); assert.equal(mins(p), m);
  set.height = 150; assert.ok(minsFor(8000) < m); set.height = 0; done();
});
test('changer la durée refait le parcours ; la même durée garde ses réglages ; une durée choisie n\'est jamais allongée', async () => {
  const e = await init(); const p = villeProg('porto', 'm20'); assert.equal(mins(p), 20); assert.equal(p.stopSteps, undefined);
  p.steps[0].s = 2; assert.equal(villeProg('porto', 'm20'), p); assert.equal(p.steps[0].s, 2);   // même durée : rien ne bouge
  assert.equal(villeProg('porto'), p); assert.equal(p.steps[0].s, 2);   // sans choix : la durée du parcours
  assert.equal(refit(p), false); assert.equal(mins(p), 20);   // 20 min sur une boucle de 4,8 km : pas d'allongement
  villeProg('porto', 'p5000'); assert.equal(p.stopSteps, 5000); villeProg('porto', ''); assert.equal(p.goal, undefined); assert.equal(p.stopSteps, undefined); assert.ok(plannedKm(p) >= 4.83);
  setGoal(p, 'm45'); assert.equal(mins(p), 45);
  set.cityGoal = 'm30'; e.el('pvils').onclick({target: {closest: s => s.includes('data-city') ? {dataset: {city: 'porto'}} : null}}); await flush(); assert.equal(mins(p), 30); assert.equal(p.goal, 'm30'); delete set.cityGoal;
  run.on = false; done();
});
test('lecteur : un compte de pas s\'affiche avec l\'empreinte, la petite carte montre le morceau marché ou compte les tours', async () => {
  const e = await setup(); const walker = {stop() {}, walk() {}, map: {path: 'M0 0', streets: 'M0 5', lengthM: 1000, at: () => ({x: 0, y: 0, street: ''})}};
  Object.assign(Ct, {p: null, walk: null, open: async () => ({startWalk: async () => walker})});
  const long = {id: 'v', name: 'V', theme: 'ville', city: 'rome', steps: [{d: 3600, s: 3, i: 0}], stopSteps: 6000};   // 3 km sur une boucle de 1 km
  Vd.load(long); await flush(); await flush(); assert.equal(e.el('cmapp').style.strokeDasharray, ''); assert.equal(e.el('cmapt').hidden, false); assert.equal(e.el('cmapt').textContent, 'tour 1/3');
  Ct.sync(2.5); assert.equal(e.el('cmapt').textContent, 'tour 3/3'); Ct.sync(9); assert.equal(e.el('cmapt').textContent, 'tour 3/3');
  Vd.cur = {id: 'x', type: 'video'}; run.steps = 1500; Vd.hud(long, 0, 3600, -1); assert.match(e.el('hud').innerHTML, /<b>1\s500<\/b><span>👣 \/ 6\s000<\/span>/); Vd.cur = null;
  Vd.load({...long, city: 'paris', steps: [{d: 600, s: 3, i: 0}]}); await flush(); await flush();   // 500 m sur 1 km : la moitié du tracé
  assert.equal(e.el('cmapp').style.strokeDasharray, '50.0 101.0'); assert.equal(e.el('cmapt').hidden, true);
  walker.map.lengthM = 0; Ct.plan(); assert.equal(e.el('cmapp').style.strokeDasharray, ''); Vd.load(null); done();
});
test('vignette d\'une ville : sa mini capture en 3D et sa boucle en petit ; sans capture, la boucle ; sans rien, la teinte seule', async () => {
  await init();
  assert.match(thumb('porto'), /^<span class="vthumb shot" style="background-position:0 -\d+px;background-color:hsl\(\d+ 45% 20%\)"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M[^"]+" stroke="hsl\(\d+ 85% 72%\)"\/><\/svg><\/span>$/);
  assert.match(thumb('doha-souq-waqif'), /background-position:0 0px;/);   // la première case de la planche
  assert.doesNotMatch(thumb('porto', undefined, -1), /shot|background-position/); assert.match(thumb('porto', undefined, -1), /<path/);
  assert.doesNotMatch(thumb('nulle-part'), /<path|shot/); assert.notEqual(thumb('porto').match(/hsl\(\d+/)[0], thumb('rome').match(/hsl\(\d+/)[0]);
  done();
});
