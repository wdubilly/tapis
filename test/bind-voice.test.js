import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { fillVoices, bindVoice, bindPitch } from '../src/bind-voice.js';
import { initVoice, V } from '../src/voice.js';
import { set } from '../src/store.js';

const voices = [{name: 'Thomas <fr>', lang: 'fr-FR'}, {name: 'Amélie', lang: 'fr-CA'}, {name: 'Alex', lang: 'en-US'}];
test('fillVoices : voix françaises seulement, voix choisie sélectionnée', async () => {
  const e = await setup({voices}); initVoice(); set.voiceName = 'Amélie'; fillVoices(); const h = e.el('vname').innerHTML;
  assert.match(h, /Automatique/); assert.match(h, /Thomas &lt;fr&gt; · fr-FR/); assert.doesNotMatch(h, /Alex/); assert.equal(e.el('vname').value, 'Amélie'); set.voiceName = 'Inconnue'; fillVoices(); assert.equal(e.el('vname').value, ''); done();
});
test('fillVoices : sans voix française, toutes les voix', async () => {
  const e = await setup({voices: [voices[2]]}); initVoice(); set.voiceName = ''; fillVoices(); assert.match(e.el('vname').innerHTML, /Alex/); done();
});
test('bindVoice : réglages affichés et enregistrés, liste mise à jour au changement de voix', async () => {
  const e = await setup({voices}); initVoice(); set.voice = true; set.rate = 1.2; bindVoice(); assert.equal(e.el('von').checked, true); assert.equal(e.el('vrate').value, 1.2); assert.match(e.el('vname').innerHTML, /Thomas/);
  e.speech.voices = [voices[2]]; e.speech.l.voiceschanged(); assert.doesNotMatch(e.el('vname').innerHTML, /Thomas/);
  e.el('von').onchange({target: {checked: false}}); assert.equal(set.voice, false); e.el('vname').onchange({target: {value: 'Alex'}}); assert.equal(set.voiceName, 'Alex'); e.el('vrate').onchange({target: {value: '0.8'}}); assert.equal(set.rate, .8); done();
});
test('bindVoice : navigateur sans écouteur d\'événements de voix', async () => {
  const e = await setup({voices}); initVoice(); e.speech.addEventListener = undefined; bindVoice(); assert.match(e.el('vname').innerHTML, /Thomas/); done();
});
test('bindVoice : synthèse vocale absente', async () => {
  const e = await setup({speech: false}); initVoice(); bindVoice(); assert.match(e.el('vnote').textContent, /ne propose pas de synthèse vocale/); assert.equal(e.el('von').disabled, true); assert.equal(e.el('vtest').disabled, true); assert.equal(e.el('rtest').disabled, true); assert.equal(V.ok, false); done();
});
test('test de la voix : phrase prononcée même coach coupé, réglage restauré', async () => {
  const e = await setup({voices}); initVoice(); set.voice = false; set.rate = 1; bindVoice(); e.el('vtest').onclick(); assert.equal(e.speech.spoken.length, 1); assert.match(e.speech.spoken[0].text, /^Bonjour ! Prêt pour la montée au col \?/); assert.equal(set.voice, false); assert.equal(e.speech.cancels, 1); done();
});
test('timbre de la voix : grave, naturel ou aigu, le même réglage dans Réglages et dans le panneau ⚙ ; essai depuis le panneau', async () => {
  const e = await setup({voices}); initVoice(); set.voice = true; set.pitch = 1; bindVoice();
  assert.equal(e.el('vpitch').value, '1'); e.el('rpitch').onchange({target: {value: '1.3'}}); assert.equal(set.pitch, 1.3); assert.equal(e.el('vpitch').value, '1.3');
  set.pitch = 0.7; bindPitch('vpitch'); assert.equal(set.pitch, 1, 'l\'ancien « plus grave » revient au naturel'); assert.equal(e.el('vpitch').value, '1');
  e.el('vpitch').onchange({target: {value: '1.3'}}); assert.equal(e.el('rpitch').value, '1.3');
  e.el('rtest').onclick(); assert.equal(e.speech.spoken.at(-1).pitch, 1.3); done();
});
