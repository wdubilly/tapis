import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { editSummary } from '../src/editor.js';
import { bindNav, showView } from '../src/nav.js';
import { leaveSub, subOf, toUrl } from '../src/router.js';
import { ctx } from '../src/store.js';

const init = async o => {
  const e = await setup(o); e.doc.one.main = new El('main'); e.doc.all['nav button[data-v]'] = []; e.el('plsel').value = 'rando';
  bindNav(); bindEditor(); ctx.progs = [mkProg()]; return e;
};
const open = e => e.el('plist').onclick({target: {closest: () => ({dataset: {e: 't'}})}});
const pop = e => { for (const f of e.win.popstate) f(); };

test('subOf / toUrl / leaveSub : suite de l\'adresse, entrée marquée, fermeture par retour arrière ou remplacement', async () => {
  const e = await setup(); assert.equal(subOf('#parcours/modifier/p1'), 'modifier/p1'); assert.equal(subOf('#parcours'), ''); assert.equal(subOf(''), '');
  toUrl('prog', false, 'modifier/a'); assert.equal(location.hash, '#parcours/modifier/a'); assert.deepEqual(history.state, {sub: true});
  leaveSub('prog'); assert.equal(location.hash, ''); assert.deepEqual(e.hist.calls.at(-1), ['back']);
  location.hash = '#parcours/modifier/a'; leaveSub('prog'); assert.equal(location.hash, '#parcours'); assert.deepEqual(e.hist.calls.at(-1), ['replace', '#parcours']);
  let n = 0; leaveSub('prog', () => n++); assert.equal(n, 1);   // sans retour arrière : suite tout de suite
  toUrl('prog', false, 'mes-parcours'); leaveSub('prog', () => n++); assert.equal(n, 2); assert.deepEqual(e.hist.calls.at(-1), ['back']);   // après le popstate
  toUrl('prog', false, 'mes-parcours'); history.back(); assert.equal(n, 2);   // une seule fois
  done();
});
test('éditeur : ouvert → adresse #parcours/modifier/<id> ; Annuler ou Enregistrer → retour arrière, brouillon oublié', async () => {
  const e = await init(); showView('prog'); open(e); assert.equal(location.hash, '#parcours/modifier/t'); assert.match(e.sess.getItem('tapis.brouillon'), /"id":"t"/);
  e.el('pcancel').onclick(); assert.equal(location.hash, '#parcours'); assert.equal(e.el('peditWrap').hidden, true); assert.equal(e.sess.getItem('tapis.brouillon'), null);
  open(e); e.el('psave').onclick(); assert.equal(location.hash, '#parcours'); done();
});
test('éditeur : Précédent le referme, Suivant le rouvre avec les changements non enregistrés', async () => {
  const e = await init(); showView('prog'); open(e); e.el('pname').value = 'Brouillon'; ctx.edit.steps[0].s = 6; editSummary();
  e.hist.back(); assert.equal(e.el('peditWrap').hidden, true);
  location.hash = '#parcours/modifier/t'; pop(e); assert.equal(e.el('peditWrap').hidden, false); assert.equal(ctx.edit.name, 'Brouillon'); assert.equal(ctx.edit.steps[0].s, 6);
  assert.equal(ctx.progs[0].steps[0].s, 3); done();
});
test('actualisation : l\'adresse rouvre l\'éditeur ; parcours introuvable ou adresse inconnue → la liste', async () => {
  const e = await init(); showView('prog', true, 'modifier/t'); assert.equal(e.el('peditWrap').hidden, false); assert.equal(ctx.edit.name, 'Test');
  e.el('pcancel').onclick(); assert.deepEqual(e.hist.calls.at(-1), ['replace', '#parcours']);   // rien à défaire : on remplace l'adresse
  showView('prog', true, 'modifier/inconnu'); assert.equal(e.el('peditWrap').hidden, true); assert.equal(location.hash, '#parcours');
  showView('prog', true, 't'); assert.equal(e.el('peditWrap').hidden, true); assert.equal(location.hash, '#parcours'); done();
});
test('brouillon illisible ou stockage refusé : on repart du parcours enregistré, sans erreur', async () => {
  let e = await init(); e.sess.setItem('tapis.brouillon', '{abîmé'); showView('prog', true, 'modifier/t'); assert.equal(ctx.edit.name, 'Test'); done();
  e = await init({quota: true}); showView('prog'); open(e); assert.equal(e.sess.getItem('tapis.brouillon'), null); assert.equal(location.hash, '#parcours/modifier/t'); done();
});
test('page d\'un mode : sa propre adresse (#parcours/mes-parcours/<mode>), « ← Changer de mode » ou retour arrière → les tuiles', async () => {
  const e = await init(); showView('prog'); assert.equal(e.el('phome').hidden, false); assert.equal(e.el('plib').hidden, true);
  ctx.progs = [mkProg(), mkProg(undefined, 'u')]; showView('prog'); e.el('pill').onclick(); assert.equal(location.hash, '#parcours/mes-parcours/illus'); assert.equal(e.el('phome').hidden, true); assert.equal(e.el('plib').hidden, false);
  assert.match(e.el('plist').innerHTML, /data-k="illus"/);
  e.el('plibback').onclick(); assert.equal(e.el('phome').hidden, false); assert.equal(e.el('plib').hidden, true); assert.deepEqual(e.hist.calls.at(-1), ['back']);
  location.hash = '#parcours/mes-parcours/rando'; pop(e); assert.equal(e.el('plib').dataset.mode, 'rando');
  location.hash = '#parcours/mes-parcours/inconnu'; pop(e); assert.equal(e.el('plib').dataset.mode, 'illus');
  location.hash = '#parcours/mes-parcours'; pop(e); assert.equal(e.el('plib').hidden, false);   // adresse ouverte directement, ou retour depuis l'éditeur
  location.hash = '#parcours'; pop(e); assert.equal(e.el('plib').hidden, true); done();
});
