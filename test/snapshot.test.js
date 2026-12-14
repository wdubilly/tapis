import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { useProg, begin, mkProg } from './helpers/prog.js';
import { snap, recover, bindSnapshot, SNAP, guard } from '../src/snapshot.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';

const saved = (e, o = {}) => e.storage.setItem('tapis.cur', JSON.stringify({prog: mkProg(), dist: 1, climb: 5, kcal: 20, steps: 100, samples: [], load: 2, startAt: 5, said: ['mid'], acc: 70, at: Date.now(), ...o}));
test('snap ne fait rien hors séance, sinon enregistre l\'état', async () => {
  const e = await setup(); snap(); assert.equal(e.storage.getItem('tapis.cur'), null);
  useProg(e); await begin(e); snap(); const c = JSON.parse(e.storage.getItem('tapis.cur')); assert.equal(c.prog.name, 'Test'); assert.deepEqual(c.said, [...run.said]); assert.ok(SNAP.every(k => k in c || run[k] === undefined)); done();
});
test('recover : rien d\'enregistré ou séance vide', async () => {
  const e = await setup(); await recover(); assert.equal(run.on, false); saved(e, {prog: {name: 'x', steps: []}}); await recover(); assert.equal(run.on, false); done();
});
test('recover : une séance trop ancienne, trop courte ou déjà finie est abandonnée', async () => {
  const e = await setup(); for (const o of [{at: Date.now() - 13 * 3600e3}, {acc: 2}, {acc: 500}]) { saved(e, o); await recover(); assert.equal(e.storage.getItem('tapis.cur'), null); assert.equal(run.on, false); } done();
});
test('recover : reprise acceptée, séance en pause', async () => {
  const e = await setup(); e.el('v-run').hidden = true; saved(e); const p = recover(); await flush(); assert.equal(e.el('v-run').hidden, false); assert.match(e.el('dlgt').textContent, /« Test », 01:10 de marche/); e.el('dlgok').onclick(); await p;
  assert.equal(run.on, true); assert.equal(run.paused, true); assert.equal(run.idx, 1); assert.equal(run.acc, 70); assert.equal(run.said.has('mid'), true); assert.match(e.el('stepnow').innerHTML, /Séance retrouvée/); done();
});
test('recover : sans liste d\'annonces, et refus : la séance est enregistrée puis terminée', async () => {
  const e = await setup(); saved(e, {said: undefined}); const p = recover(); await flush(); e.el('dlgno').onclick(); await p; await flush();
  assert.equal(run.on, false); assert.equal(ctx.hist.length, 1); done();
});
test('bindSnapshot : sauvegarde à la fermeture et quand la page se cache', async () => {
  const e = await setup(); useProg(e); await begin(e); bindSnapshot(); e.win.pagehide[0](); assert.ok(e.storage.getItem('tapis.cur'));
  e.storage.removeItem('tapis.cur'); e.doc.visibilityState = 'visible'; e.doc.emit('visibilitychange'); assert.equal(e.storage.getItem('tapis.cur'), null);
  e.doc.visibilityState = 'hidden'; e.doc.emit('visibilitychange'); assert.ok(e.storage.getItem('tapis.cur')); done();
});
test('quitter la page pendant une séance demande confirmation ; hors séance, rien', async () => {
  await setup(); const ev = () => ({prevented: false, returnValue: undefined, preventDefault() { this.prevented = true; }});
  run.on = false; const a = ev(); guard(a); assert.equal(a.prevented, false);
  run.on = true; const b = ev(); guard(b); assert.equal(b.prevented, true); assert.equal(b.returnValue, ''); run.on = false; done();
});
