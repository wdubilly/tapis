import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { applyUi, bindAppearance, showDonate, UIS } from '../src/appearance.js';
import { DEFAULTS, set, load } from '../src/store.js';
import { L } from '../src/i18n.js';

const boutons = e => { const bs = Object.keys(UIS).map(ui => Object.assign(new El('', 'button'), {dataset: {ui}})); e.el('uipick').all.button = bs; return bs; };
test('apparence : énergique par défaut, valeur inconnue ramenée à énergique ; un choix « sombre » déjà fait reste', async () => {
  const e = await setup(); const bs = boutons(e); delete set.ui; applyUi(); assert.equal(e.doc.documentElement.dataset.ui, 'energique'); assert.equal(bs[1].attrs['aria-pressed'], true); assert.equal(bs[0].attrs['aria-pressed'], false);
  set.ui = 'inconnu'; applyUi(); assert.equal(e.doc.documentElement.dataset.ui, 'energique'); assert.equal(DEFAULTS.ui, 'energique');
  set.ui = 'sombre'; applyUi(); assert.equal(e.doc.documentElement.dataset.ui, 'sombre'); done();
});
test('apparence : choix mémorisé, couleur de la barre du navigateur suivie', async () => {
  const e = await setup(); const bs = boutons(e); const meta = new El('', 'meta'); e.doc.one['meta[name=theme-color]'] = meta; bindAppearance();
  bs[2].onclick(); assert.equal(set.ui, 'nature'); assert.equal(e.doc.documentElement.dataset.ui, 'nature'); assert.equal(meta.attrs.content, '#f4efe2'); assert.equal(load('tapis.settings.v1', {}).ui, 'nature'); assert.equal(bs[2].attrs['aria-pressed'], true); assert.equal(bs[0].attrs['aria-pressed'], false);
  bs[1].onclick(); assert.equal(meta.attrs.content, '#fff6ec'); done();
});
test('apparence : appliquée avant le chargement des écrans (pas encore de boutons), sans erreur', async () => {
  const e = await setup(); e.doc.getElementById = () => null; set.ui = 'nature'; applyUi(); assert.equal(e.doc.documentElement.dataset.ui, 'nature'); done();
});
test('langue : choix affiché, enregistré, puis page rechargée pour refaire tous les textes', async () => {
  const e = await setup(); set.lang = undefined; bindAppearance(); assert.equal(e.el('llang').value, ''); assert.match(e.el('appver').textContent, /^Treadtrek version \d+\.\d+\.\d+ du \d+ \S+ 20\d\d$/);
  assert.equal(e.el('lkpres').href, './?site'); assert.equal(e.el('lklegal').href, 'legal.html'); L.lang = 'en'; bindAppearance();
  assert.equal(e.el('lkpres').href, 'en/?site'); assert.equal(e.el('lkcontact').href, 'en/contact.html'); assert.equal(e.el('lksobre').href, 'en/?site#sobre'); L.lang = 'fr';
  showDonate(''); assert.equal(e.el('lkdon').hidden, true); showDonate('https://ko-fi.com/x'); assert.equal(e.el('lkdon').hidden, false); assert.equal(e.el('lkdon').href, 'https://ko-fi.com/x');   // dons : cachés tant que rien n'est configuré
  e.el('llang').onchange({target: {value: 'en'}}); assert.equal(set.lang, 'en'); assert.equal(location.reloads, 1); bindAppearance(); assert.equal(e.el('llang').value, 'en'); set.lang = ''; done();
});
test('unités : choix affiché, enregistré, puis page rechargée en km ou en miles ; la langue change aussi la voix', async () => {
  const e = await setup(); set.units = undefined; set.voiceName = 'Amélie'; bindAppearance(); assert.equal(e.el('lunits').value, '');
  e.el('lunits').onchange({target: {value: 'mi'}}); assert.equal(set.units, 'mi'); assert.equal(location.reloads, 1); bindAppearance(); assert.equal(e.el('lunits').value, 'mi');
  e.el('llang').onchange({target: {value: 'fr'}}); assert.equal(set.voiceName, ''); set.units = set.lang = ''; done();
});
