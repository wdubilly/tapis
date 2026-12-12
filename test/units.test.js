import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { MI, U, dU, dst, inSpd, pickUnits, sU, spd, toKm, toKmh, unitHtml } from '../src/units.js';
import { L } from '../src/i18n.js';
import { minutes, phrase, sayDist, sn } from '../src/format.js';
import { renderHist, bindHistory } from '../src/histview.js';
import { renderGoals, RECS } from '../src/history.js';
import { V } from '../src/voice.js';
import { ctx, set } from '../src/store.js';

const back = () => { U.mi = false; L.lang = 'fr'; L.loc = 'fr-FR'; set.units = ''; set.goalKm = ''; };
test('unités : choix des Réglages, sinon selon le pays du téléphone', async () => {
  await setup(); const mi = (u, l) => { set.units = u; navigator.language = l; pickUnits(); return U.mi; };
  assert.equal(mi('', 'en-US'), true); assert.equal(mi('', 'en-GB'), true); assert.equal(mi('', 'fr-FR'), false); assert.equal(mi('', undefined), false);
  assert.equal(mi('km', 'en-US'), false); assert.equal(mi('mi', 'fr-FR'), true); delete navigator.language; back(); done();
});
test('unités : conversions affichage et saisie, en km (sans changement) et en miles', async () => {
  await setup(); assert.equal(spd(5), 5); assert.equal(toKmh(5), 5); assert.equal(dst(3), 3); assert.equal(toKm(3), 3); assert.equal(sU(), 'km/h'); assert.equal(dU(), 'km');
  U.mi = true; assert.equal(spd(MI * 3), 3); assert.equal(toKmh(3), MI * 3); assert.equal(dst(MI), 1); assert.equal(toKm(2), 2 * MI); assert.equal(inSpd(5), 3.1);
  assert.equal(sU(), 'mph'); assert.equal(dU(), 'mi'); back(); done();
});
test('unités : écran HTML converti en miles (libellés et champs de vitesse), intact en km', async () => {
  await setup(); const h = '<label>Vitesse (km/h)</label><input id="a" data-kmh value="5" min="1" max="16"><input id="b" value="5">';
  assert.equal(unitHtml(h), h); U.mi = true; const m = unitHtml(h);
  assert.match(m, /Vitesse \(mph\)/); assert.match(m, /id="a" data-kmh value="3.1" min="0.6" max="9.9"/); assert.match(m, /id="b" value="5"/); back(); done();
});
test('coach en anglais et en miles : nombres, distances, vitesses, durées', async () => {
  await setup(); assert.equal(sn(4.5), '4 virgule 5'); assert.equal(phrase(4.5, 0), '4 virgule 5 kilomètres heure, sur le plat'); assert.equal(minutes(61), '1 minute 1 secondes');
  L.lang = 'en'; assert.equal(sn(4.5), '4.5'); assert.equal(sayDist(2), '2 kilometres'); assert.equal(phrase(4.5, 8), '4.5 kilometres per hour, incline 8 percent');
  assert.equal(minutes(150), '2 minutes 30 seconds'); U.mi = true; assert.equal(sayDist(MI * 2), '2 miles'); assert.equal(phrase(MI * 3, 0), '3 miles per hour, on the flat');
  L.lang = 'fr'; assert.equal(phrase(MI * 3, 2), '3 miles à l\'heure, pente 2 pour cent'); back(); done();
});
test('historique en miles : distances, vitesses, objectif saisi en miles et gardé en km', async () => {
  const e = await setup(); U.mi = true; L.lang = 'en'; L.loc = 'en-US';
  ctx.hist = [{id: 'a', at: Date.now(), name: 'x', theme: 'foret', done: true, dur: 1800, km: MI * 2, climb: 40, kcal: 150, avg: MI * 3, maxS: MI * 4, maxI: 8, steps: 0, load: 0, hrAvg: 0, hrMax: 0}];
  renderHist(); const h = e.el('hbody').innerHTML;
  assert.match(h, /Miles per week/); assert.match(h, /<b>2\.0<\/b> mi/); assert.match(h, /Average speed <b>3\.0<\/b> mph/); assert.match(h, /This week · 1 session</);
  bindHistory(); e.el('hgoal').onchange({target: {id: 'ggk', value: '10'}}); assert.equal(set.goalKm, 16.1); renderGoals();
  assert.match(e.el('hgoal').innerHTML, /Miles per week/); assert.match(e.el('hgoal').innerHTML, /value="10"/); assert.equal(RECS[0][2](MI * 5), '5.0 mi');
  ctx.hist = []; back(); done();
});
test('voix : celle de la langue et du pays de l\'appli, sinon de la langue', async () => {
  await setup(); V.ok = true; set.voiceName = ''; L.lang = 'en'; L.loc = 'en-GB';
  globalThis.speechSynthesis.voices = [{name: 'Fr', lang: 'fr-FR'}, {name: 'Us', lang: 'en_US'}, {name: 'Uk', lang: 'en-GB'}]; assert.equal(V.pick().name, 'Uk');
  L.loc = 'en-AU'; assert.equal(V.pick().name, 'Us'); back(); done();
});
