import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { showView, bindNav } from '../src/nav.js';
import { ctx } from '../src/store.js';

const buttons = e => { const bs = ['run', 'prog', 'media', 'hist', 'dev', 'reg'].map(v => Object.assign(new El('', 'button'), {dataset: {v}})); e.doc.all['nav button'] = bs; e.el('plsel').value = 'rando'; return bs; };
test('showView : un seul écran visible, bouton courant marqué', async () => {
  const e = await setup(); const bs = buttons(e); showView('hist'); assert.equal(e.el('v-hist').hidden, false); assert.equal(e.el('v-run').hidden, true); assert.equal(bs[3].attrs['aria-current'], true); assert.equal(bs[0].attrs['aria-current'], false);
  assert.match(e.el('hbody').innerHTML, /Aucune séance/); done();
});
test('showView : médias, séance, parcours (listes, plan) et appareil', async () => {
  const e = await setup(); buttons(e); showView('media'); assert.match(e.el('mlist').innerHTML, /Aucune musique/);
  e.el('peditWrap').hidden = false; showView('prog'); assert.equal(e.el('plistWrap').hidden, false); assert.equal(e.el('peditWrap').hidden, true); assert.equal(e.el('pgen').hidden, true); assert.equal(e.el('pgpx').hidden, true); assert.match(e.el('plan').innerHTML, /Plan d'entraînement/); assert.ok(e.el('plist').innerHTML.includes('pitem') || ctx.progs.length === 0);
  showView('run'); assert.equal(e.el('v-run').hidden, false); showView('dev'); assert.equal(e.el('v-dev').hidden, false); assert.equal(e.el('v-run').hidden, true); done();
});
test('bindNav : les boutons changent d\'écran', async () => {
  const e = await setup(); const bs = buttons(e); e.doc.one.main = new El('main'); bindNav(); bs[4].onclick(); assert.equal(e.el('v-dev').hidden, false); bs[5].onclick(); assert.equal(e.el('v-reg').hidden, false); assert.equal(e.el('v-dev').hidden, true); bs[1].onclick(); assert.equal(e.el('v-prog').hidden, false); done();
});
test('redimensionnement : redessine la séance et les parcours ou l\'éditeur', async () => {
  const e = await setup(); buttons(e); e.doc.one.main = new El('main'); bindNav(); const f = ResizeObserver.last.f; e.el('v-prog').hidden = true; f();
  showView('prog'); e.el('peditWrap').hidden = true; f(); ctx.edit = {id: 'x', name: 'N', theme: 'foret', steps: []}; e.el('peditWrap').hidden = false; f(); assert.ok(e.el('pcap')); done();
});
