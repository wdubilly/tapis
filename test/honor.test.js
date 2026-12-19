import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { bindHonor, honorHtml } from '../src/honor.js';
import { ctx } from '../src/store.js';
import { V } from '../src/voice.js';

test('bilan d\'un tapis sans Bluetooth, sans ceinture cardio : « J\'ai bien marché sur mon tapis » fait compter la séance', async () => {
  const e = await setup(); const said = [], say = V.say; V.say = m => said.push(m);
  assert.equal(honorHtml(undefined), ''); assert.equal(honorHtml({manual: true}), ''); assert.equal(honorHtml({sim: true}), '');   // déjà comptée, ou simulateur
  assert.match(honorHtml({manual: true, sim: true}), /<div class="note" id="honor">Tapis sans Bluetooth : cette séance ne compte pas encore.*id="bhonor">J'ai bien marché sur mon tapis<\/button>/);
  ctx.hist = [{at: 1, dur: 3700, manual: true, sim: true}]; bindHonor(); e.el('bhonor').onclick();
  assert.equal(ctx.hist[0].sim, undefined); assert.equal(ctx.hist[0].honor, true); assert.match(e.el('honor').textContent, /^Merci ! Séance comptée.*Nouvelle ville gagnée : Pune, vieille ville !$/);
  assert.match(said.at(-1), /Nouvelle ville gagnée/); assert.match(e.storage.getItem('tapis.history.v1'), /"honor":true/);
  ctx.hist = [{at: 1, dur: 60, manual: true, sim: true}]; said.length = 0; bindHonor(); e.el('bhonor').onclick(); assert.equal(e.el('honor').textContent, 'Merci ! Séance comptée pour ton niveau et tes villes.'); assert.equal(said.length, 0);
  V.say = say; ctx.hist = []; done();
});
test('pas de bouton dans le bilan : rien à lier', async () => {
  const e = await setup(); const get = e.doc.getElementById; e.doc.getElementById = id => id === 'bhonor' ? null : get(id);
  assert.doesNotThrow(() => bindHonor()); e.doc.getElementById = get; done();
});
