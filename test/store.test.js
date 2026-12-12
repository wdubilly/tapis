import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { load, save, set, ctx, initStore, saveProgs, saveSet, saveHist, savePlan, saveMedia, DEFAULTS } from '../src/store.js';

test('load renvoie la valeur enregistrée, ou le défaut', async () => {
  const e = await setup(); e.storage.setItem('a', '{"x":1}'); e.storage.setItem('b', 'null'); e.storage.setItem('c', 'pas du json');
  assert.deepEqual(load('a', 0), {x: 1}); assert.equal(load('b', 7), 7); assert.equal(load('c', 8), 8); assert.equal(load('absent', 9), 9); done();
});
test('save écrit en JSON et ignore un stockage plein', async () => {
  let e = await setup(); save('k', {v: 1}); assert.equal(e.storage.getItem('k'), '{"v":1}');
  e = await setup({quota: true}); save('k', 1); assert.equal(e.storage.getItem('k'), null); done();
});
test('premier démarrage : parcours fournis et réglages par défaut', async () => {
  const e = await setup();
  assert.equal(ctx.progs.length, 6); assert.deepEqual({...set, cd: DEFAULTS.cd}, DEFAULTS); assert.deepEqual(ctx.hist, []); assert.equal(ctx.plan, null);
  assert.equal(e.storage.getItem('tapis.parcours.v2'), 'true'); done();
});
test('parcours déjà enregistrés : les parcours commentés sont ajoutés une seule fois', async () => {
  const e = await setup();
  e.storage.setItem('tapis.parcours.v2', 'false');
  e.storage.setItem('tapis.programs.v1', JSON.stringify([{id: 'p1', theme: 'inconnu', name: 'Le mien', steps: [{d: 60, s: 4, i: 0}]}, {id: 'c1', theme: 'foret', name: 'x', steps: []}]));
  initStore();
  assert.deepEqual(ctx.progs.map(p => p.id), ['c2', 'c3', 'c4', 'p1', 'c1']);
  const mine = ctx.progs.find(p => p.id === 'p1'); assert.equal(mine.theme, 'foret'); assert.equal(mine.steps[0].say, '');
  initStore(); assert.equal(ctx.progs.length, 5); done();
});
test('les réglages enregistrés remplacent les défauts, et les anciens sont effacés', async () => {
  const e = await setup(); e.storage.setItem('tapis.settings.v1', '{"smax":9,"extra":1}'); initStore();
  assert.equal(set.smax, 9); assert.equal(set.smin, 1); assert.equal(set.extra, 1);
  e.storage.setItem('tapis.settings.v1', '{}'); initStore(); assert.equal(set.extra, undefined); done();
});
test('historique, plan et médias sont relus ; un plan inconnu est abandonné', async () => {
  const e = await setup();
  e.storage.setItem('tapis.history.v1', '[{"id":"s1"}]'); e.storage.setItem('tapis.media.v1', '[{"id":"m1"}]');
  e.storage.setItem('tapis.plan.v1', '{"id":"reprise","start":1,"done":[]}'); initStore();
  assert.equal(ctx.hist[0].id, 's1'); assert.equal(ctx.media[0].id, 'm1'); assert.equal(ctx.plan.id, 'reprise');
  e.storage.setItem('tapis.plan.v1', '{"id":"inconnu"}'); initStore(); assert.equal(ctx.plan, null); done();
});
test('les fonctions save* écrivent sous la bonne clé', async () => {
  const e = await setup(); ctx.plan = {id: 'lest'}; ctx.hist = [1]; ctx.media = [2];
  saveProgs(); saveSet(); saveHist(); savePlan(); saveMedia();
  for (const k of ['programs', 'settings', 'history', 'plan', 'media']) assert.ok(e.storage.getItem('tapis.' + k + '.v1') !== null, k);
  done();
});
