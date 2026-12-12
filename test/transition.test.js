import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { useProg, begin, mkProg } from './helpers/prog.js';
import { transition } from '../src/transition.js';
import { stopRun } from '../src/session.js';
import { run } from '../src/runstate.js';
import { set } from '../src/store.js';

test('transition : 3, 2, 1 avant le changement d\'étape, un bip par seconde, puis disparaît', async () => {
  const e = await setup(); set.beep = true; useProg(e, [{d: 20, s: 3, i: 0}, {d: 20, s: 5, i: 2}]); await begin(e);
  const v = () => e.nav.vibrations.length, v0 = v();
  tick(16000); assert.equal(e.el('tcd').hidden, true); assert.equal(v(), v0);
  tick(1000); assert.equal(e.el('tcd').hidden, false); assert.equal(e.el('tcdn').textContent, 3); assert.match(e.el('tcdt').textContent, /Ensuite : 5,0 km\/h · pente 2 %/);
  tick(1000); assert.equal(e.el('tcdn').textContent, 2); tick(1000); assert.equal(e.el('tcdn').textContent, 1); assert.equal(v(), v0 + 3);
  tick(1000); assert.equal(e.el('tcd').hidden, true); assert.equal(run.idx, 1); done();
});
test('transition : pas de compte à rebours en pause, sur la dernière étape ni sur une étape très courte', async () => {
  const e = await setup(); const p = mkProg([{d: 20, s: 3, i: 0}, {d: 5, s: 4, i: 0}, {d: 20, s: 3, i: 0}]); Object.assign(run, {on: true, paused: false, tn: 0});
  transition(p, 0, 18); assert.equal(e.el('tcd').hidden, false);
  run.paused = true; transition(p, 0, 18); assert.equal(e.el('tcd').hidden, true); run.paused = false;
  transition(p, 1, 23); assert.equal(e.el('tcd').hidden, true); transition(p, 2, 47); assert.equal(e.el('tcd').hidden, true); run.on = false; done();
});
test('transition : l\'arrêt de la séance masque le compte à rebours', async () => {
  const e = await setup(); useProg(e, [{d: 20, s: 3, i: 0}, {d: 20, s: 5, i: 2}]); await begin(e); tick(17000); assert.equal(e.el('tcd').hidden, false);
  await stopRun(false); assert.equal(e.el('tcd').hidden, true); done();
});
