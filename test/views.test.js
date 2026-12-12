import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { loadViews, parkViews, unparkView } from '../src/views.js';
import { $, parked } from '../src/dom.js';
import { El } from './helpers/dom.js';

test('loadViews : les cinq écrans sont chargés en parallèle', async () => {
  const e = await setup(); const urls = []; globalThis.fetch = async u => { urls.push(u); return {ok: true, text: async () => '<i>' + u + '</i>'}; };
  await loadViews(); assert.deepEqual(urls.sort(), ['views/dev.html', 'views/hist.html', 'views/media.html', 'views/prog.html', 'views/reg.html', 'views/run.html']); assert.equal(e.el('v-run').innerHTML, '<i>views/run.html</i>'); done();
});
test('loadViews : écran introuvable', async () => {
  await setup(); globalThis.fetch = async u => ({ok: !u.includes('hist'), text: async () => ''}); await assert.rejects(loadViews(), /écran hist introuvable/); done();
});
test('écrans non ouverts : retirés de la page, toujours trouvés par $, remis une seule fois à la première ouverture', async () => {
  const e = await setup(); const main = new El('main'); e.doc.one.main = main; const run = e.el('v-run'), btn = new El('bstart');
  run.one['[id="bstart"]'] = btn; parkViews(); assert.deepEqual(run.calls, [['remove']]); assert.equal(parked.size, 6);
  const real = e.doc.getElementById; e.doc.getElementById = () => null;   // hors de la page : le vrai navigateur ne les trouve plus
  assert.equal($('v-run'), run); assert.equal($('bstart'), btn); assert.equal($('inconnu'), null); e.doc.getElementById = real;
  unparkView('run'); unparkView('run'); assert.deepEqual(main.calls, [['append', run]]); assert.equal(parked.size, 5);
  for (const v of ['prog', 'media', 'hist', 'dev', 'reg']) unparkView(v); assert.equal(parked.size, 0); done();
});
