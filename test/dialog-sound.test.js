import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { ask } from '../src/dialog.js';
import { beep } from '../src/sound.js';
import { set } from '../src/store.js';

test('ask : OK répond oui, Annuler répond non', async () => {
  const e = await setup();
  const p = ask('Question ?', 'Oui', 'Non'); assert.equal(e.el('dlg').open, true); assert.equal(e.el('dlgt').textContent, 'Question ?');
  assert.equal(e.el('dlgno').hidden, false); e.el('dlgok').onclick(); assert.equal(await p, true); assert.equal(e.el('dlg').open, false);
  const q = ask('Autre ?'); assert.equal(e.el('dlgok').textContent, 'OK'); assert.equal(e.el('dlgno').textContent, 'Annuler'); e.el('dlgno').onclick(); assert.equal(await q, false); done();
});
test('ask sans bouton d\'annulation', async () => {
  const e = await setup(); const p = ask('Info', 'OK', null); assert.equal(e.el('dlgno').hidden, true); assert.equal(e.el('dlgno').textContent, ''); e.el('dlgok').onclick(); await p; done();
});
test('beep : rien si le bip est désactivé', async () => {
  const e = await setup(); set.beep = false; beep(); assert.deepEqual(e.nav.vibrations, []); done();
});
test('beep : repli sur webkitAudioContext, puis vibration', async () => {
  const e = await setup(); set.beep = true; const A = globalThis.AudioContext; delete globalThis.AudioContext; globalThis.webkitAudioContext = A;
  beep(); assert.deepEqual(e.nav.vibrations, [150]); beep(1); assert.equal(e.nav.vibrations.length, 2); done();
});
test('beep : une erreur de vibration ou d\'audio est ignorée', async () => {
  const e = await setup(); set.beep = true; e.nav.vibrate = () => { throw new Error('refusé'); }; beep(1); done();
});
import { applause } from '../src/sound.js';
test('applaudissements : rien si les bips sont coupés ; sinon des claquements planifiés ; une erreur audio est ignorée', async () => {
  await setup(); const R = Math.random; set.beep = false; applause(); set.beep = true; applause(); applause(1); Math.random = () => 1; applause(1); Math.random = () => 0; applause(1); Math.random = R; Math.random = () => { throw new Error('refusé'); }; applause(); Math.random = R; done();
});
