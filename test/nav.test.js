import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { showView, bindNav } from '../src/nav.js';
import { ctx } from '../src/store.js';

const buttons = e => { const bs = ['run', 'prog', 'media', 'hist', 'dev'].map(v => Object.assign(new El('', 'button'), {dataset: {v}})); e.doc.all['nav button[data-v]'] = bs; e.el('plsel').value = 'rando'; return bs; };
test('showView : un seul écran visible, bouton courant marqué', async () => {
  const e = await setup(); const bs = buttons(e); showView('hist'); assert.equal(e.el('v-hist').hidden, false); assert.equal(e.el('v-run').hidden, true); assert.equal(bs[3].attrs['aria-current'], true); assert.equal(bs[0].attrs['aria-current'], false);
  assert.match(e.el('hbody').innerHTML, /Aucune séance/); done();
});
test('showView : médias, séance, parcours (listes, plan) et appareil', async () => {
  const e = await setup(); buttons(e); showView('media'); assert.match(e.el('mlist').innerHTML, /Aucune musique/);
  e.el('peditWrap').hidden = false; showView('prog'); assert.equal(e.el('plistWrap').hidden, false); assert.equal(e.el('peditWrap').hidden, true); assert.equal(e.el('pgen').hidden, true); assert.equal(e.el('pgpx').hidden, true); assert.match(e.el('plan').innerHTML, /Training mood<small>Plan sur plusieurs jours/); assert.equal(e.el('plist').innerHTML, '', 'cartes des séances : salle ouverte seulement');
  showView('run'); assert.equal(e.el('v-run').hidden, false); showView('dev'); assert.equal(e.el('v-dev').hidden, false); assert.equal(e.el('v-run').hidden, true); done();
});
test('bindNav : les boutons changent d\'écran', async () => {
  const e = await setup(); const bs = buttons(e); e.doc.one.main = new El('main'); bindNav(); bs[4].onclick(); assert.equal(e.el('v-dev').hidden, false); bs[1].onclick(); assert.equal(e.el('v-prog').hidden, false); assert.equal(document.title, 'Marcher · Treadtrek');
  e.el('skip').onclick(); assert.deepEqual(e.el('main').calls.at(-1), ['focus']); done();   // « Aller au contenu » et titre propre à l'écran
});
test('redimensionnement : redessine la séance et les parcours ou l\'éditeur', async () => {
  const e = await setup(); buttons(e); e.doc.one.main = new El('main'); bindNav(); const f = ResizeObserver.last.f; e.el('v-prog').hidden = true; f();
  showView('prog'); e.el('peditWrap').hidden = true; f(); ctx.edit = {id: 'x', name: 'N', theme: 'foret', steps: []}; e.el('peditWrap').hidden = false; f(); assert.ok(e.el('pcap')); done();
});
test('onglet Réglages : comme les autres ; rouvert depuis une de ses pages, il revient à son menu (et non à l\'écran d\'avant)', async () => {
  const e = await setup(); const bs = buttons(e), reg = Object.assign(new El('', 'button'), {dataset: {v: 'reg'}}); e.doc.all['nav button[data-v]'].push(reg); e.doc.one.main = new El('main'); bindNav();
  bs[2].onclick(); showView('reg', false, 'coach'); assert.equal(e.el('rp-coach').hidden, false); assert.equal(reg.attrs['aria-current'], true); assert.equal(bs[2].attrs['aria-current'], false);
  reg.onclick(); assert.equal(e.el('v-reg').hidden, false); assert.equal(e.el('rp-coach').hidden, true); assert.equal(e.el('rmenu').hidden, false); assert.equal(e.el('v-media').hidden, true); done();
});
test('accueil : la carte du plan n\'y est jamais (elle est dans Training mood) ; un plan en cours n\'y laisse qu\'une ligne', async () => {
  const e = await setup(); buttons(e); ctx.plan = null; showView('prog'); assert.equal(e.el('plan').hidden, true); assert.equal(e.el('pplan').hidden, true);
  ctx.plan = {id: 'rando', start: Date.now() - 864e5, load0: 0, done: []}; showView('prog'); assert.equal(e.el('plan').hidden, true); assert.equal(e.el('pplan').hidden, false); ctx.plan = null; done();
});
