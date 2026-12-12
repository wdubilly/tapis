import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { Orient } from '../src/orient.js';
import { bindRun } from '../src/bind-run.js';
import { stopRun } from '../src/session.js';

const reset = () => { Orient.mode = null; };
test('écran non tactile ou sans verrouillage : rien n\'est forcé', async () => {
  const e = await setup(); reset(); await Orient.start(); assert.equal(Orient.mode, null); assert.equal(e.orient.locked.length, 0);
  const f = await setup({coarse: true}); reset(); screen.orientation = undefined; assert.equal(Orient.ok(), false); assert.ok(f); done();
});
test('démarrage : plein écran, paysage verrouillé, bouton « Portrait » affiché', async () => {
  const e = await setup({coarse: true}); reset(); await Orient.start(); assert.equal(Orient.mode, 'landscape'); assert.deepEqual(e.orient.locked, ['landscape']);
  for (const id of ['bori', 'vori']) { assert.equal(e.el(id).hidden, false); assert.equal(e.el(id).textContent, '↻ Portrait'); } assert.deepEqual(e.doc.documentElement.calls.at(-1), ['fs']); done();
});
test('le bouton alterne portrait et paysage, sans redemander le plein écran', async () => {
  const e = await setup({coarse: true}); reset(); await Orient.start(); e.doc.fullscreenElement = e.doc.documentElement; const n = e.doc.documentElement.calls.length;
  await Orient.toggle(); assert.equal(Orient.mode, 'portrait'); assert.equal(e.el('bori').textContent, '↻ Paysage'); assert.deepEqual(e.orient.locked, ['landscape', 'portrait']); assert.equal(e.doc.documentElement.calls.length, n);
  await Orient.toggle(); assert.equal(Orient.mode, 'landscape'); assert.equal(e.el('vori').textContent, '↻ Portrait'); done();
});
test('refus du navigateur : ignoré', async () => {
  const e = await setup({coarse: true}); reset(); e.orient.lock = async () => { throw new Error('non'); }; await Orient.start(); assert.equal(Orient.mode, 'landscape'); done();
});
test('fin de séance : orientation libérée, plein écran quitté, boutons masqués', async () => {
  const e = await setup({coarse: true}); reset(); await Orient.stop(); assert.equal(e.orient.unlocked, 0); await Orient.start(); e.doc.fullscreenElement = e.doc.documentElement; await Orient.stop();
  assert.equal(Orient.mode, null); assert.equal(e.orient.unlocked, 1); assert.equal(e.doc.fullscreenElement, null); assert.equal(e.el('bori').hidden, true);
  await Orient.start(); await Orient.stop(); assert.equal(e.orient.unlocked, 2);
  await Orient.start(); e.doc.fullscreenElement = e.doc.documentElement; e.doc.exitResult = Promise.reject(new Error('non')); await Orient.stop(); assert.equal(Orient.mode, null); done();
});
test('séance : paysage au démarrage, bouton de la page et de la vidéo, libéré à l\'arrêt', async () => {
  const e = await setup({coarse: true}); reset(); useProg(e); bindRun(); await begin(e); await flush(); assert.equal(Orient.mode, 'landscape'); assert.deepEqual(e.orient.locked, ['landscape']);
  e.el('bori').onclick(); await flush(); assert.equal(Orient.mode, 'portrait'); e.el('vori').onclick(); await flush(); assert.equal(Orient.mode, 'landscape'); await stopRun(false); await flush(); assert.equal(Orient.mode, null); done();
});
test('reprise après pause : paysage et plein écran remis, choix « portrait » respecté', async () => {
  const e = await setup({coarse: true}); reset(); const { Vd } = await import('../src/video.js'); const { pauseRun } = await import('../src/session.js'); Vd.cur = {id: 'v', type: 'video'}; useProg(e); await begin(e); await flush();
  await pauseRun(); e.doc.fullscreenElement = null; e.el('vwrap').classList.remove('theater'); e.orient.locked.length = 0; await pauseRun(); await flush(); assert.equal(Orient.mode, 'landscape'); assert.deepEqual(e.orient.locked, ['landscape']); assert.equal(e.el('vwrap').classList.contains('theater'), true);
  await Orient.toggle(); await pauseRun(); await pauseRun(); await flush(); assert.equal(Orient.mode, 'portrait'); await stopRun(false); Vd.cur = null; done();
});
