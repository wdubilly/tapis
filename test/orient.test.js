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
test('démarrage : en portrait, rien de verrouillé ; le bouton propose « Paysage »', async () => {
  const e = await setup({coarse: true}); reset(); Orient.start(); assert.equal(Orient.mode, 'portrait'); assert.deepEqual(e.orient.locked, []);
  for (const id of ['bori', 'vori']) { assert.equal(e.el(id).hidden, false); assert.equal(e.el(id).textContent, '↻ Paysage'); } done();
});
test('le bouton alterne paysage et portrait ; le plein écran n\'est demandé qu\'une fois ; un refus est ignoré', async () => {
  const e = await setup({coarse: true}); reset(); Orient.start(); await Orient.toggle(); assert.equal(Orient.mode, 'landscape'); assert.deepEqual(e.orient.locked, ['landscape']);
  assert.deepEqual(e.doc.documentElement.calls.at(-1), ['fs']); e.doc.fullscreenElement = e.doc.documentElement; const n = e.doc.documentElement.calls.length;
  matchMedia = q => ({matches: true}); await Orient.toggle(); assert.equal(Orient.mode, 'portrait'); assert.equal(e.doc.documentElement.calls.length, n);
  matchMedia = q => ({matches: !q.includes('landscape')}); e.orient.lock = async () => { throw new Error('non'); }; await Orient.toggle(); assert.equal(Orient.mode, 'landscape'); done();
});
test('le bouton propose l\'inverse de l\'orientation réelle : téléphone couché sans rien verrouiller → « Portrait », et il suit quand on le tourne', async () => {
  const e = await setup({coarse: true, land: true}); reset(); Orient.start(); assert.equal(e.el('bori').textContent, '↻ Portrait');
  matchMedia = q => ({matches: !q.includes('landscape')}); screen.orientation.onchange(); assert.equal(e.el('vori').textContent, '↻ Paysage'); done();
});
test('quitter l\'écran Séance : orientation libérée, plein écran quitté, boutons masqués', async () => {
  const e = await setup({coarse: true}); reset(); await Orient.stop(); assert.equal(e.orient.unlocked, 0); Orient.start(); e.doc.fullscreenElement = e.doc.documentElement; await Orient.stop();
  assert.equal(Orient.mode, null); assert.equal(e.orient.unlocked, 1); assert.equal(e.doc.fullscreenElement, null); assert.equal(e.el('bori').hidden, true);
  Orient.start(); e.doc.fullscreenElement = e.doc.documentElement; e.doc.exitResult = Promise.reject(new Error('non')); await Orient.stop(); assert.equal(Orient.mode, null); done();
});
test('séance : portrait au départ, paysage d\'un geste ; la fin ne fait rien basculer, quitter l\'écran Séance le rend', async () => {
  const e = await setup({coarse: true}); reset(); useProg(e); bindRun(); await begin(e); await flush(); assert.equal(Orient.mode, 'portrait'); assert.deepEqual(e.orient.locked, []);
  e.el('bori').onclick(); await flush(); assert.equal(Orient.mode, 'landscape'); await stopRun(true); await flush(); assert.equal(Orient.mode, 'landscape', 'la fin ne bascule rien');
  const { showView } = await import('../src/nav.js'); showView('hist'); await flush(); assert.equal(Orient.mode, null); done();
});
test('reprise après pause : le choix (paysage ou portrait) est gardé', async () => {
  const e = await setup({coarse: true}); reset(); const { pauseRun } = await import('../src/session.js'); useProg(e); await begin(e); await flush();
  await Orient.toggle(); await pauseRun(); await pauseRun(); await flush(); assert.equal(Orient.mode, 'landscape'); await stopRun(false); reset(); done();
});
