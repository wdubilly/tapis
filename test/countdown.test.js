import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg } from './helpers/prog.js';
import { countdown } from '../src/countdown.js';
import { startRun } from '../src/session.js';
import { DEFAULTS, set } from '../src/store.js';
import { run } from '../src/runstate.js';

test('compte à rebours : 3 par défaut, 0 = aucun', async () => {
  assert.equal(DEFAULTS.cd, 3); const e = await setup(); e.el('cd').hidden = true; set.cd = 0; assert.equal(await countdown(), true); assert.equal(e.el('cd').hidden, true); done();
});
test('compte à rebours : 3, 2, 1 puis départ, un bip par seconde', async () => {
  const e = await setup(); set.cd = 3; const p = countdown(); let fin = null; p.then(v => { fin = v; });
  assert.equal(e.el('cd').hidden, false); assert.equal(e.el('cdn').textContent, 3); tick(1000); assert.equal(e.el('cdn').textContent, 2); tick(1000); assert.equal(e.el('cdn').textContent, 1);
  await flush(); assert.equal(fin, null); tick(1000); assert.equal(await p, true); assert.equal(e.el('cd').hidden, true); assert.equal(e.nav.vibrations.length, 3); done();
});
test('compte à rebours : « Annuler » l\'interrompt', async () => {
  const e = await setup(); set.cd = 5; const p = countdown(); tick(1000); e.el('cdno').onclick(); assert.equal(await p, false); assert.equal(e.el('cd').hidden, true); tick(10000); assert.equal(e.el('cdn').textContent, 4); done();
});
test('startRun : le tapis ne démarre qu\'après le compte à rebours, et pas si on annule', async () => {
  const e = await setup(); useProg(e); set.cd = 2;
  let p = startRun(); await flush(); e.el('dlgok').onclick(); await flush(); assert.equal(run.on, false); assert.equal(e.el('cd').hidden, false); tick(1000); tick(1000); tick(1000); await p; assert.equal(run.on, true);
  run.on = false; clearTimeout(run.timer);
  p = startRun(); await flush(); e.el('dlgok').onclick(); await flush(); e.el('cdno').onclick(); await p; assert.equal(run.on, false); done();
});
