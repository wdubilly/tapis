import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { Chr, dv16 } from './helpers/bt.js';
import { device, named, U, withBt } from './helpers/devs.js';
import { adoptLimits, announced, limitsNote, tighten } from '../src/limits.js';
import { bindDevice } from '../src/bind-device.js';
import { connect } from '../src/connection.js';
import { set } from '../src/store.js';

test('limites annoncées : vitesse et pente du tapis, ou rien', async () => {
  await setup();
  assert.deepEqual(announced({vitesse: [1, 16, 0.1], inclinaison: [0, 12, 1]}), {smin: 1, smax: 16, imax: 12});
  assert.deepEqual(announced({vitesse: [0.8, 6, 0.1]}), {smin: 0.8, smax: 6}); assert.deepEqual(announced({vitesse: [1, 6, 0.1], inclinaison: [0, 0, 1]}), {smin: 1, smax: 6});
  assert.match(limitsNote({vitesse: [1, 6, 0.1]}), /annonce : vitesse de 1 à 6 km\/h\.<br>/);
  assert.equal(announced({vitesse: [0, 0, 0]}), undefined); assert.equal(announced(), undefined); assert.equal(limitsNote(undefined), ''); done();
});
test('rappel à la connexion : les deux limites ; le bouton seulement si elles diffèrent ; reprises sur appui, enregistrées', async () => {
  const e = await setup(); set.smin = 1; set.smax = 12; set.imax = 15;
  assert.doesNotMatch(limitsNote({vitesse: [1, 12, 0.1], inclinaison: [0, 15, 1]}), /blim/);
  const chars = {0x2ad9: new Chr(0x2ad9), 0x2ad4: new Chr(0x2ad4), 0x2ad5: new Chr(0x2ad5)}; chars[0x2ad4].val = dv16(80, 600, 10); chars[0x2ad5].val = dv16(0, 100, 10);
  withBt(e, device('Pad', named(U.ftms, 0x1826, chars))); bindDevice(); await connect();
  // Plus larges que le tapis, les limites de Treadtrek sont resserrées d'office (6 km/h, 10 %) ; la vitesse min (1) reste, plus prudente.
  const note = e.el('proto').innerHTML; assert.match(note, /Ton tapis annonce : vitesse de 0,8 à 6 km\/h, pente jusqu'à 10 %/); assert.match(note, /ajustées à ton tapis : vitesse de 1 à 6 km\/h, pente jusqu'à 10 %/);
  assert.deepEqual([set.smin, set.smax, set.imax], [1, 6, 10]); assert.equal(e.el('lsmax').value, 6); assert.match(note, /id="blim"/);
  const other = {id: 'autre'}; e.el('proto').onclick({target: other}); assert.equal(set.smin, 1);
  const btn = {id: 'blim'}; e.el('proto').onclick({target: btn}); assert.deepEqual([set.smin, set.smax, set.imax], [0.8, 6, 10]); assert.equal(btn.disabled, true); assert.match(btn.textContent, /reprises/);
  assert.equal(e.el('lsmax').value, 6); assert.equal(JSON.parse(e.storage.getItem('tapis.set.v1') || '{}').smax ?? 6, 6);
  adoptLimits({}); assert.equal(set.smax, 6);
  adoptLimits({vitesse: [0, 8, 0.1]}); assert.deepEqual([set.smin, set.smax, set.imax], [0.5, 8, 10]); done();
});
test('resserrer : jamais élargir ; une vitesse min au-delà de la max du tapis est ramenée ; rien d\'annoncé, rien ne change', async () => {
  await setup(); Object.assign(set, {smin: 2, smax: 8, imax: 5});
  assert.equal(tighten({vitesse: [1, 16, 0.1], inclinaison: [0, 15, 1]}), false); assert.deepEqual([set.smin, set.smax, set.imax], [2, 8, 5]);
  assert.match(limitsNote({vitesse: [1, 16, 0.1]}), /Limites de Treadtrek : vitesse de 2 à 8/);
  Object.assign(set, {smin: 7, smax: 12, imax: 15}); assert.equal(tighten({vitesse: [1, 6, 0.1]}), true); assert.deepEqual([set.smin, set.smax, set.imax], [6, 6, 15]);
  assert.equal(tighten({}), false); done();
});

test('tapis sans pente motorisée : une note le dit, rien pour les autres', async () => {
  await setup(); const { noInclineNote } = await import('../src/limits.js');
  assert.equal(noInclineNote(undefined), ''); assert.equal(noInclineNote({noIncline: false}), ''); assert.match(noInclineNote({noIncline: true}), /pas de pente motorisée/); done();
});
