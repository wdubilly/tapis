import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { bindNav, showView } from '../src/nav.js';
import { bindModes, focusMode, renderResume } from '../src/modes.js';
import { run } from '../src/runstate.js';
import { ctx, save } from '../src/store.js';

const nav = e => { const bs = ['prog', 'media', 'hist', 'dev'].map(v => Object.assign(new El('', 'button'), {dataset: {v}})); e.doc.all['nav button[data-v]'] = bs; e.el('plsel').value = 'rando'; return bs; };
test('Marcher : un mode choisi prend l\'écran, « ← Changer de mood » revient au choix', async () => {
  const e = await setup(); nav(e); bindModes();
  focusMode(true); assert.equal(e.el('phome').classList.contains('focus'), true); assert.equal(e.el('pmodes').hidden, false);
  e.el('pmodes').onclick(); assert.equal(e.el('phome').classList.contains('focus'), false); assert.equal(e.el('pmodes').hidden, true); assert.equal(e.el('v-prog').hidden, false);
  showView('run'); e.el('pback').onclick(); assert.equal(e.el('v-prog').hidden, false); done();
});
test('Marcher : « Reprendre » le dernier parcours, s\'il existe encore ; il ouvre l\'écran de départ', async () => {
  const e = await setup(); nav(e); bindModes(); ctx.progs = [{id: 'c1', name: 'Sentier forestier', steps: [{d: 60, s: 4, i: 0}]}];
  save('tapis.last', 'zz'); renderResume(); assert.equal(e.el('presume').hidden, true); assert.equal(e.el('presumen').textContent, '');
  save('tapis.last', 'c1'); renderResume(); assert.equal(e.el('presume').hidden, false); assert.equal(e.el('presumen').textContent, 'Sentier forestier');
  save('tapis.lastDone', 'c1'); renderResume(); assert.equal(e.el('presume').hidden, true, 'allée au bout : rien à reprendre'); localStorage.removeItem('tapis.lastDone'); renderResume();
  let changed = 0; e.el('psel').onchange = () => { changed++; }; e.el('presume').onclick(); assert.equal(e.el('psel').value, 'c1'); assert.equal(changed, 1); assert.equal(e.el('v-run').hidden, false); done();
});
test('onglets : l\'écran de départ appartient à Marcher ; pendant une séance, Marcher ramène au lecteur', async () => {
  const e = await setup(); const bs = nav(e); e.doc.one.main = new El('main'); bindNav();
  showView('run'); assert.equal(bs[0].attrs['aria-current'], true);
  run.on = true; bs[0].onclick(); assert.equal(e.el('v-run').hidden, false); run.on = false; bs[0].onclick(); assert.equal(e.el('v-prog').hidden, false); done();
});
