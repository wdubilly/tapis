import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { boot, start } from '../src/main.js';

const sw = () => { const regs = []; navigator.serviceWorker = {regs, addEventListener() {}, register: u => { regs.push(u); return navigator.serviceWorker.result ?? Promise.resolve(); }}; return navigator.serviceWorker; };
const page = e => { e.doc.one.main = new El('main'); e.doc.all['nav button[data-v]'] = []; e.el('plsel').value = 'rando'; };   // le vrai navigateur choisit la 1re option
test('boot : écrans chargés, onglets branchés, service worker enregistré', async () => {
  const e = await setup(); page(e); const s = sw(); await boot(); assert.match(e.el('v-run').innerHTML, /views\/run\.html/); assert.equal(e.el('v-prog').hidden, false); assert.equal(e.el('v-run').hidden, true); assert.match(e.el('welcome').innerHTML, /Complète ton profil/); assert.deepEqual(s.regs, ['sw.js']); assert.equal(e.el('conn').textContent !== undefined, true); done();
});
test('boot : pas de service worker hors https ou sans prise en charge ; échec d\'enregistrement journalisé', async () => {
  const e = await setup(); page(e); location.protocol = 'http:'; sw(); await boot(); assert.equal(navigator.serviceWorker.regs.length, 0);
  location.protocol = 'https:'; delete navigator.serviceWorker; await boot(); const s = sw(); s.result = Promise.reject(new Error('refusé')); await boot(); await flush(); assert.equal(s.regs.length, 1); done();
});
test('start : erreur de chargement affichée à la place de l\'appli', async () => {
  const e = await setup(); page(e); globalThis.fetch = async () => ({ok: false}); start(); await flush(); await flush(); assert.equal(e.el('nobt').hidden, false); assert.match(e.el('nobt').textContent, /^Chargement impossible : écran \w+ introuvable$/); done();
});
test('entry : lance l\'appli à l\'import', async () => {
  const e = await setup(); page(e); sw(); await import('../src/entry.js'); await flush(); await flush(); assert.match(e.el('v-dev').innerHTML, /views\/dev\.html/); done();
});
test('boot : la page actualisée rouvre l\'onglet de l\'adresse, sans entrée d\'historique en plus', async () => {
  const e = await setup({hash: '#historique'}); page(e); sw(); await boot(); assert.equal(e.el('v-hist').hidden, false); assert.equal(e.el('v-prog').hidden, true);
  assert.equal(e.hist.calls.filter(c => c[0] === 'push').length, 0); assert.equal(location.hash, '#historique'); done();
});
test('boot : randonnées d\'avant converties (échauffement sur le sentier) et enregistrées, endroit de reprise oublié', async () => {
  const e = await setup(); page(e); sw(); const old = {id: 'r', name: 'R', theme: 'foret', route: [[0, 0], [1, 1]], steps: [{d: 180, s: 3.9, i: 0, say: ''}, {d: 300, s: 4.5, i: 3, say: ''}, {d: 180, s: 3.7, i: 0, say: ''}]};
  localStorage.setItem('tapis.programs.v1', JSON.stringify([old])); localStorage.setItem('tapis.reprise.v1', JSON.stringify({r: 400}));
  await boot(); const p = JSON.parse(localStorage.getItem('tapis.programs.v1'))[0]; assert.equal(p.wu, 1); assert.equal(p.steps[0].i, 2);
  assert.deepEqual(JSON.parse(localStorage.getItem('tapis.reprise.v1')), {}); done();
});
