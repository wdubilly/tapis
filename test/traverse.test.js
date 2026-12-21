import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, tick, flush } from './helpers/setup.js';
import { begin } from './helpers/prog.js';
import { isLong, stageBar, stageChips, stageDone, stageOf, stagesOf } from '../src/traverse.js';
import { bestOf } from '../src/hikelist.js';
import { stopRun } from '../src/session.js';
import { run } from '../src/runstate.js';
import { ctx, set } from '../src/store.js';

// une randonnée GPX de 2 h : 4 étapes de 30 min de plat à 4 km/h
const R = (min = 120) => ({id: 'g', name: 'Grande', theme: 'foret', route: [[0, 0], [1, 1]], steps: [{d: 300, s: 3.5, i: 0}, {d: min * 60 - 600, s: 4, i: 0}, {d: 300, s: 3.5, i: 0}]});

test('grande traversée : une randonnée de plus d\'une heure ; étapes comptées tant que l\'endroit est gardé, remises à zéro à l\'arrivée', async () => {
  await setup(); localStorage.removeItem('tapis.traversee.v1');
  assert.equal(isLong(R()), true); assert.equal(isLong(R(50)), false); assert.equal(isLong({steps: R().steps}), false); assert.equal(isLong(null), false);
  assert.equal(stageDone(R(50), true), 0, 'courte : pas d\'étapes');
  assert.equal(stageDone(R(), true), 1); assert.equal(stageDone(R(), true), 2); assert.equal(stagesOf('g'), 2);
  assert.equal(stageDone(R(), false), 3, 'arrivée : la dernière étape'); assert.equal(stagesOf('g'), 0);
  set.stage = 1800; assert.equal(stageOf(R()), 1800); assert.equal(stageOf(R(50)), 0); delete set.stage; assert.equal(stageOf(R()), 0); done();
});
test('étape du jour : pastilles pour une longue randonnée seulement ; le choix est gardé', async () => {
  const e = await setup(); delete set.stage; stageChips(R(50)); assert.equal(e.el('ostagew').hidden, true);
  stageChips(R()); assert.equal(e.el('ostagew').hidden, false); assert.match(e.el('ostage').innerHTML, /data-v="0" aria-pressed="true">Tout d&#39;un coup<.*data-v="1800"[^>]*>30 min<.*data-v="3600"[^>]*>1 h</);
  e.el('ostage').onchange({target: {value: '2700'}}); assert.equal(set.stage, 2700); stageChips(R()); assert.match(e.el('ostage').innerHTML, /data-v="2700" aria-pressed="true"/); delete set.stage; done();
});
test('carte : l\'avancement (étape, km faits sur le total) quand un endroit est gardé', async () => {
  await setup(); localStorage.removeItem('tapis.reprise.v1'); assert.equal(stageBar(R()), '');
  localStorage.setItem('tapis.reprise.v1', JSON.stringify({g: 3600})); localStorage.setItem('tapis.traversee.v1', JSON.stringify({g: 2}));
  assert.match(stageBar(R()), /^<div class="trav"><div class="travbar"><i style="width:\d+%"><\/i><\/div><span>Étape 2 faite · 4,0 sur 7,9 km<\/span><\/div>$/);
  assert.equal(stageBar(R(50)), '', 'courte : pas de barre'); localStorage.removeItem('tapis.reprise.v1'); localStorage.removeItem('tapis.traversee.v1'); done();
});
test('en séance : l\'étape du jour finie, la séance s\'arrête d\'elle-même et garde l\'endroit ; une étape ne compte pas pour le meilleur temps', async () => {
  const e = await setup(); localStorage.removeItem('tapis.reprise.v1'); localStorage.removeItem('tapis.traversee.v1'); ctx.hist = [];
  ctx.progs = [R()]; e.el('psel').value = 'g'; set.stage = 1800; await begin(e); assert.equal(run.stage, 1800);
  for (let k = 0; k < 31; k++) tick(60000); await flush(); assert.equal(run.on, false, 'arrêtée au bout de 30 min');
  assert.match(e.el('stepnow').innerHTML, /^<b>Étape terminée<\/b>/); assert.match(e.el('stepnow').innerHTML, /Étape 1 faite : la prochaine fois, tu repars d'ici/);
  assert.equal(stagesOf('g'), 1); assert.equal(ctx.hist[0].part, true, 'endroit gardé : une étape'); assert.equal(bestOf('Grande'), null, 'une étape : pas de meilleur temps');
  ctx.hist[0].part = false; assert.equal(bestOf('Grande'), ctx.hist[0].dur, 'marchée d\'un trait : meilleur temps');
  delete set.stage; await stopRun(false); ctx.hist = []; localStorage.removeItem('tapis.reprise.v1'); localStorage.removeItem('tapis.traversee.v1'); done();
});
test('arrivée après plusieurs étapes : la traversée est saluée, et le compte des étapes repart de zéro', async () => {
  const e = await setup(); localStorage.removeItem('tapis.reprise.v1'); localStorage.setItem('tapis.traversee.v1', JSON.stringify({g: 2})); ctx.hist = []; delete set.stage;
  ctx.progs = [R()]; e.el('psel').value = 'g'; await begin(e); for (let k = 0; k < 122; k++) tick(60000); await flush();
  assert.match(e.el('stepnow').innerHTML, /^<b>Parcours terminé<\/b>/); assert.match(e.el('stepnow').innerHTML, /Traversée terminée en 3 étapes, bravo !/); assert.equal(stagesOf('g'), 0);
  ctx.hist = []; localStorage.removeItem('tapis.traversee.v1'); done();
});
