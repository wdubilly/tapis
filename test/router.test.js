import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { ROUTES, toUrl, viewOf } from '../src/router.js';
import { bindNav, showView } from '../src/nav.js';

const page = e => { e.doc.one.main = new El('main'); e.doc.all['nav button[data-v]'] = []; e.el('plsel').value = 'rando'; };
const shown = e => Object.keys(ROUTES).filter(v => !e.el('v-' + v).hidden);

test('viewOf : onglet lu dans l\'adresse, avec ou sans barre, en majuscules ; vide ou inconnu → Parcours', () => {
  assert.equal(viewOf('#historique'), 'hist'); assert.equal(viewOf('#/seance'), 'run'); assert.equal(viewOf('#Reglages'), 'reg'); assert.equal(viewOf('#tapis'), 'dev');
  assert.equal(viewOf(''), 'prog'); assert.equal(viewOf('#'), 'prog'); assert.equal(viewOf('#nimporte'), 'prog');
  for (const [v, r] of Object.entries(ROUTES)) assert.equal(viewOf('#' + r), v);
});
test('toUrl : nouvelle entrée d\'historique, remplacement, rien si l\'adresse est déjà la bonne', async () => {
  const e = await setup(); toUrl('hist'); assert.equal(location.hash, '#historique'); toUrl('hist'); toUrl('media', true);
  assert.deepEqual(e.hist.calls, [['push', '#historique'], ['replace', '#medias']]); done();
});
test('navigation : chaque onglet écrit son adresse ; Précédent / Suivant affichent l\'onglet sans nouvelle entrée', async () => {
  const e = await setup(); page(e); bindNav(); showView('hist'); assert.equal(location.hash, '#historique'); assert.deepEqual(shown(e), ['hist']);
  showView('media'); assert.equal(e.hist.calls.length, 2);
  location.hash = '#historique'; for (const f of e.win.popstate) f(); assert.deepEqual(shown(e), ['hist']); assert.equal(e.hist.calls.length, 2);
  location.hash = '#inconnu'; for (const f of e.win.popstate) f(); assert.deepEqual(shown(e), ['prog']); assert.deepEqual(e.hist.calls.at(-1), ['replace', '#parcours']); done();
});
