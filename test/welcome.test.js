import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { initVoice } from '../src/voice.js';
import { greeting, missing, renderWelcome } from '../src/welcome.js';
import { who } from '../src/who.js';
import { ctx, set } from '../src/store.js';

test('accueil : bonjour, bon après-midi ou bonsoir, avec le prénom si on le connaît', async () => {
  await setup(); set.name = ''; assert.equal(greeting(8), 'Bonjour'); assert.equal(who(), '');
  set.name = 'Wilfried'; assert.equal(greeting(14), 'Bon après-midi Wilfried'); assert.equal(greeting(20), 'Bonsoir Wilfried'); assert.equal(who(), ', Wilfried'); done();
});
test('accueil : rappel tant que le profil est incomplet, bouton qui ouvre la page Profil des réglages', async () => {
  const e = await setup(); Object.assign(set, {name: '', age: '', sex: '', height: ''}); ctx.hist = [];
  assert.deepEqual(missing(), ['prénom', 'âge', 'sexe', 'taille']); renderWelcome(new Date(2026, 11, 12, 9));
  const h = e.el('welcome').innerHTML; assert.match(h, /Bonjour/); assert.match(h, /Complète ton profil \(prénom, âge, sexe, taille\)/); assert.match(h, /Une petite marche/);
  e.doc.all['nav button[data-v]'] = []; e.el('welcome').onclick({target: {id: 'autre'}}); assert.equal(location.hash, '');
  e.el('welcome').onclick({target: {id: 'wprof'}}); assert.equal(location.hash, '#reglages/profil'); assert.equal(e.el('v-reg').hidden, false); assert.equal(e.el('rp-profil').hidden, false); done();
});
test('accueil : profil complet, encouragement selon les séances de la semaine, prénom protégé', async () => {
  const e = await setup(); Object.assign(set, {name: '<b>Wil', age: 50, sex: 'h', height: 171}); const now = new Date(2026, 11, 12, 15);
  ctx.hist = [{at: now.getTime() - 1000}, {at: now.getTime() - 3600e3 * 24 * 40}]; assert.deepEqual(missing(), []);
  renderWelcome(now); let h = e.el('welcome').innerHTML; assert.match(h, /1 séance cette semaine/); assert.doesNotMatch(h, /Complète/); assert.match(h, /&lt;b&gt;Wil/);
  ctx.hist.push({at: now.getTime() - 2000}); renderWelcome(now); assert.match(e.el('welcome').innerHTML, /2 séances cette semaine/); done();
});
test('voix : le coach s\'adresse à la personne par son prénom', async () => {
  const e = await setup(); initVoice(); set.name = 'Wilfried'; useProg(e); await begin(e);
  assert.ok(e.speech.spoken.some(u => /^On y va, Wilfried\./.test(u.text))); done();
});
