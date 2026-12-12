import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { bindRun } from '../src/bind-run.js';
import { run } from '../src/runstate.js';
import { V } from '../src/voice.js';
import { ctx, set } from '../src/store.js';

test('Démarrer lance la séance, puis met en pause / reprend', async () => {
  const e = await setup(); useProg(e); bindRun(); e.el('go').onclick(); await flush(); e.el('dlgok').onclick(); await flush(); assert.equal(run.on, true); e.el('go').onclick(); assert.equal(run.paused, true); e.el('go').onclick(); assert.equal(run.paused, false); done();
});
test('Terminer arrête la séance ; les boutons ajustent vitesse et pente', async () => {
  const e = await setup(); useProg(e); await begin(e); bindRun(); const calls = []; ctx.dev = {setSpeed: v => calls.push(['s', v]), setIncline: v => calls.push(['i', v]), stop() {}, pause() {}};
  run.s = 4; run.i = 3; for (const b of ['sp', 'sm', 'ip', 'im']) { e.el(b).onclick(); await flush(); }
  assert.deepEqual(calls, [['s', 4.5], ['i', 3], ['s', 4], ['i', 3], ['s', 4], ['i', 4], ['s', 4], ['i', 3]]);
  e.el('halt').onclick(); await flush(); assert.equal(run.on, false); done();
});
test('changement de parcours : mémorisé, compteurs remis à zéro', async () => {
  const e = await setup(); useProg(e); bindRun(); Object.assign(run, {acc: 5, dist: 1, climb: 2, kcal: 3, steps: 4}); e.el('psel').value = 't'; e.el('psel').onchange();
  assert.equal(e.storage.getItem('tapis.last'), '"t"'); assert.deepEqual([run.acc, run.dist, run.climb, run.kcal, run.steps, run.prog], [0, 0, 0, 0, 0, null]); assert.equal(e.el('stepnow').textContent, 'Prêt. Appuie sur Démarrer.'); assert.ok(set && V); done();
});
test('rafraîchissement de l\'affichage hors séance toutes les 500 ms', async () => {
  const e = await setup(); useProg(e); bindRun(); e.el('rem').textContent = 'x'; tick(600); assert.notEqual(e.el('rem').textContent, 'x'); run.on = true; e.el('rem').textContent = 'garde'; tick(600); assert.equal(e.el('rem').textContent, 'garde'); done();
});
test('retour de la page au premier plan : verrou d\'écran reposé, erreurs ignorées', async () => {
  const e = await setup(); useProg(e); await begin(e); bindRun(); e.doc.visibilityState = 'visible'; e.doc.emit('visibilitychange'); await flush(); assert.ok(run.wake);
  navigator.wakeLock = {request: async () => { throw new Error('non'); }}; e.doc.emit('visibilitychange'); await flush(); navigator.wakeLock = undefined; e.doc.emit('visibilitychange'); await flush();
  e.doc.visibilityState = 'hidden'; run.wake = null; e.doc.emit('visibilitychange'); await flush(); assert.equal(run.wake, null); run.on = false; e.doc.visibilityState = 'visible'; e.doc.emit('visibilitychange'); await flush(); done();
});
test('commandes en surimpression de la vidéo : mêmes actions que celles de la page', async () => {
  const e = await setup(); useProg(e); bindRun(); const calls = []; ctx.dev = {setSpeed: v => calls.push(['s', v]), setIncline: v => calls.push(['i', v]), start: async () => {}, stop: async () => {}, pause: async () => {}};
  e.el('vgo').onclick(); await flush(); e.el('dlgok').onclick(); await flush(); assert.equal(run.on, true); calls.length = 0; for (const b of ['vsp', 'vsm', 'vip', 'vim']) { e.el(b).onclick(); await flush(); } assert.ok(calls.some(c => c[0] === 's') && calls.some(c => c[0] === 'i')); e.el('vgo').onclick(); assert.equal(run.paused, true);
  e.el('vstop').onclick(); await flush(); assert.equal(run.on, false); done();
});
