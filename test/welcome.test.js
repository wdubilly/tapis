import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { initVoice } from '../src/voice.js';
import { greeting, missing, renderWelcome } from '../src/welcome.js';
import { who } from '../src/who.js';
import { ctx, set } from '../src/store.js';
import { firstVisit } from '../src/welcome.js';

test('accueil : bonjour, bon après-midi ou bonsoir, avec le prénom si on le connaît', async () => {
  await setup(); set.name = ''; assert.equal(greeting(8), 'Bonjour'); assert.equal(who(), '');
  set.name = 'Wilfried'; assert.equal(greeting(14), 'Bon après-midi Wilfried'); assert.equal(greeting(20), 'Bonsoir Wilfried'); assert.equal(who(), ', Wilfried'); done();
});
test('accueil : rappel tant que le profil est incomplet, bouton qui ouvre la page Profil des réglages', async () => {
  const e = await setup(); Object.assign(set, {name: '', age: '', sex: '', height: ''}); ctx.hist = [{at: 1}];   // le profil vient après la première séance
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
test('première visite : le choix s\'affiche seulement sans séance, sans tapis et sans « plus tard »', async () => {
  const e = await setup(); ctx.hist = []; ctx.dev = null; set.welcomed = false; assert.equal(firstVisit(), true);
  renderWelcome(new Date(2026, 11, 12, 9)); assert.match(e.el('welcome').innerHTML, /Première visite \?/); assert.match(e.el('welcome').innerHTML, /id="wsim"/);
  ctx.hist = [{at: 1}]; assert.equal(firstVisit(), false); ctx.hist = []; ctx.dev = {name: 'FTMS'}; assert.equal(firstVisit(), false);
  ctx.dev = null; set.welcomed = true; assert.equal(firstVisit(), false); renderWelcome(); assert.doesNotMatch(e.el('welcome').innerHTML, /Première visite/); done();
});
test('première visite : « Plus tard » masque le choix pour de bon, « Essayer sans tapis » lance le simulateur', async () => {
  const e = await setup(); ctx.hist = []; ctx.dev = null; set.welcomed = false; renderWelcome();
  await e.el('welcome').onclick({target: {id: 'wlater'}}); assert.equal(set.welcomed, true); assert.doesNotMatch(e.el('welcome').innerHTML, /Première visite/);
  assert.equal(JSON.parse(e.storage.getItem('tapis.settings.v1')).welcomed, true);
  set.welcomed = false; renderWelcome(); let picked; ctx.progs = [{id: 'c1', name: 'Sentier', steps: []}]; e.el('psel').onchange = () => { picked = e.el('psel').value; };
  await e.el('welcome').onclick({target: {id: 'wsim'}}); assert.equal(ctx.dev.name, 'Simulateur'); assert.equal(set.welcomed, true);
  assert.equal(picked, 'c1', 'la première séance est choisie'); assert.equal(e.el('v-run').hidden, false, 'prête à démarrer');
  assert.doesNotMatch(e.el('welcome').innerHTML, /Première visite/);
  ctx.dev = null; set.welcomed = false; renderWelcome(); assert.match(e.el('welcome').innerHTML, /id="wman">Mon tapis n'a pas de Bluetooth/); await e.el('welcome').onclick({target: {id: 'wman'}}); assert.equal(ctx.dev.manual, true); ctx.dev.manual = false; done();
});
test('première visite : « Connecter mon tapis » fait comme la pastille du bandeau', async () => {
  const e = await setup(); ctx.hist = []; ctx.dev = null; set.welcomed = false; renderWelcome(); let n = 0; e.el('cbtn').onclick = () => n++;
  await e.el('welcome').onclick({target: {id: 'wconn'}}); assert.equal(n, 1); assert.equal(set.welcomed, false); done();
});
test('accueil : invitation à faire son avatar, avec le profil ou seule ; « Plus tard » la retire, un avatar fait aussi', async () => {
  const e = await setup(); delete set.avatar; delete set.avatarLater; Object.assign(set, {name: '', age: '', sex: '', height: '', welcomed: true}); ctx.hist = [{at: 1}];
  renderWelcome(new Date(2026, 11, 12, 9)); assert.match(e.el('welcome').innerHTML, /Complète ton profil \(prénom, âge, sexe, taille\) pour des calories justes, et fais ton avatar/);
  Object.assign(set, {name: 'Wil', age: 50, sex: 'h', height: 171}); renderWelcome(); let h = e.el('welcome').innerHTML;
  assert.match(h, /Fais ton avatar : il marchera avec toi/); assert.match(h, /id="wprof" class="pri">Faire mon avatar/); assert.match(h, /id="wavl"/);
  e.el('welcome').onclick({target: {id: 'wavl'}}); assert.equal(set.avatarLater, true); assert.doesNotMatch(e.el('welcome').innerHTML, /avatar|note/);
  set.age = ''; renderWelcome(); h = e.el('welcome').innerHTML; assert.match(h, /Complète ton profil \(âge\) pour des calories justes\./); assert.doesNotMatch(h, /wavl/);
  delete set.avatarLater; set.avatar = {hair: 1}; set.age = 50; renderWelcome(); assert.doesNotMatch(e.el('welcome').innerHTML, /note/); delete set.avatar; done();
});
