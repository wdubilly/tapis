import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { V, initVoice } from '../src/voice.js';
import { M } from '../src/music.js';
import { Vd } from '../src/video.js';
import { set } from '../src/store.js';

const voices = [{name: 'Anglais', lang: 'en-US'}, {name: 'Canada', lang: 'fr-CA'}, {name: 'France', lang: 'fr-FR'}];
test('initVoice détecte la synthèse vocale', async () => {
  await setup(); initVoice(); assert.equal(V.ok, true);
  await setup({speech: false}); initVoice(); assert.equal(V.ok, false); assert.deepEqual(V.voices(), []); done();
});
test('pick : voix choisie, sinon fr-FR, sinon fr, sinon aucune', async () => {
  await setup({voices}); initVoice();
  set.voiceName = 'Canada'; assert.equal(V.pick().name, 'Canada');
  set.voiceName = ''; assert.equal(V.pick().name, 'France');
  globalThis.speechSynthesis.voices = [voices[0], voices[1]]; assert.equal(V.pick().name, 'Canada');
  globalThis.speechSynthesis.voices = [voices[0]]; assert.equal(V.pick(), undefined); done();
});
test('say ne parle pas si la voix est coupée, absente ou le texte vide', async () => {
  const e = await setup({voices}); initVoice();
  set.voice = false; V.say('a'); set.voice = true; V.say(''); V.ok = false; V.say('a'); assert.equal(e.speech.spoken.length, 0); done();
});
test('say parle en français, interrompt si demandé et baisse la musique', async () => {
  const e = await setup({voices}); initVoice(); set.rate = 1.2; const ducks = [], vducks = []; const d = M.duck, vd = Vd.duck; M.duck = on => ducks.push(on); Vd.duck = on => vducks.push(on);
  V.say('Bonjour'); V.say('Encore', true);
  const [u1, u2] = e.speech.spoken; assert.equal(u1.lang, 'fr-FR'); assert.equal(u1.rate, 1.2); assert.equal(u1.pitch, 1.3); assert.equal(u1.voice.name, 'France'); assert.equal(e.speech.cancels, 1);
  u1.onstart(); u1.onend(); u2.onerror(); assert.deepEqual(ducks, [true, false, false]); assert.deepEqual(vducks, [true, false, false]); M.duck = d; Vd.duck = vd; done();
});
test('say sans voix française disponible garde la voix par défaut', async () => {
  const e = await setup({voices: [voices[0]]}); initVoice(); V.say('x'); assert.equal(e.speech.spoken[0].voice, undefined); done();
});
test('prime réveille la synthèse en silence', async () => {
  const e = await setup(); initVoice(); V.prime(); assert.equal(e.speech.spoken[0].volume, 0);
  set.voice = false; V.prime(); V.ok = false; set.voice = true; V.prime(); assert.equal(e.speech.spoken.length, 1); done();
});
test('une remarque (montée, cœur) se tait si le coach parle déjà : la voix ne prend pas de retard', async () => {
  const e = await setup(); const { V, initVoice } = await import('../src/voice.js'); const { set } = await import('../src/store.js'); initVoice(); set.voice = true;
  e.speech.speaking = true; V.say('Cœur à 120.', false, true); assert.equal(e.speech.spoken.length, 0);
  V.say('Étape 2.'); assert.equal(e.speech.spoken.length, 1);   // une annonce d'étape passe toujours
  e.speech.speaking = false; e.speech.pending = true; V.say('Ça monte.', false, true); assert.equal(e.speech.spoken.length, 1);
  e.speech.pending = false; V.say('Ça monte.', false, true); assert.equal(e.speech.spoken.length, 2); done();
});
