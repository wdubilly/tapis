import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { GROUPS, PAGES, bindRegNav, showReg } from '../src/regnav.js';
import { ctx, set } from '../src/store.js';
import { APP_V } from '../src/config.js';
import { U } from '../src/units.js';
import { L } from '../src/i18n.js';

const click = (e, o) => e.el('v-reg').onclick({target: {closest: s => (s === '[data-rp]' && o.rp) ? {dataset: {rp: o.rp}} : (s === '[data-rg]' && o.rg) ? {dataset: {rg: o.rg}} : (s === '[data-rback]' && o.back) ? {} : null}});
test('réglages : menu avec un résumé par rubrique ; rubrique inconnue → le menu', async () => {
  const e = await setup(); Object.assign(set, {name: 'Léa', age: 41, weight: 62, sex: 'f', height: 168, voice: true, cd: 3, smin: 1, smax: 12, imax: 15, ui: 'nature', lastBackup: 0});
  showReg('inconnue'); assert.equal(e.el('rmenu').hidden, false); assert.equal(e.el('appver').hidden, false); for (const p of PAGES) assert.equal(e.el('rp-' + p).hidden, true);
  assert.equal(e.el('rs-profil').textContent, 'Léa · 41 ans · 62 kg'); assert.equal(e.el('rs-coach').textContent, 'Coach vocal activé · départ dans 3 s');
  assert.equal(e.el('rs-tapis').textContent, '1 à 12 km/h · pente 15 % max'); assert.equal(e.el('rs-langue').textContent, 'Français · km/h'); assert.equal(e.el('rs-apparence').textContent, 'Nature');
  assert.equal(e.el('rs-ville').textContent, 'Image équilibrée'); assert.equal(e.el('rs-donnees').textContent, 'Jamais exporté'); assert.equal(e.el('rs-auteur').textContent, 'Une appli née d\'une passion'); assert.match(e.el('rs-apropos').textContent, /^Version \d+\.\d+\.\d+ · mentions légales$/);
  Object.assign(set, {name: '', age: '', weight: 0, voice: false, cd: 0, ui: 'x', lastBackup: Date.UTC(2026, 11, 1), cityQ: 'qualite', cityW: 'pluie'}); U.mi = true; L.lang = 'en'; showReg('');
  assert.equal(e.el('rs-profil').textContent, 'to complete'); assert.equal(e.el('rs-ville').textContent, 'Beautiful picture · rain'); assert.equal(e.el('rs-coach').textContent, 'Voice coach off · immediate start');
  assert.match(e.el('rs-tapis').textContent, /^0.6 to 7.5 mph/); assert.equal(e.el('rs-langue').textContent, 'English · mph'); assert.equal(e.el('rs-apparence').textContent, 'Dark'); assert.match(e.el('rs-donnees').textContent, /2026/);
  U.mi = false; L.lang = 'fr'; done();
});
test('réglages : une rubrique ouvre sa page (#reglages/<rubrique>), « Réglages » (‹) revient au menu', async () => {
  const e = await setup(); bindRegNav(); click(e, {});
  click(e, {rp: 'apropos'}); assert.equal(e.el('rp-apropos').hidden, false); assert.equal(e.el('rmenu').hidden, true);
  click(e, {rp: 'coach'}); assert.equal(location.hash, '#reglages/coach'); assert.equal(e.el('rmenu').hidden, true); assert.equal(e.el('rp-coach').hidden, false); assert.equal(e.el('rp-profil').hidden, true);
  click(e, {back: true}); assert.equal(e.el('rmenu').hidden, false); assert.equal(e.el('rp-coach').hidden, true); assert.deepEqual(e.hist.calls.at(-1), ['back']); done();
});
test('menu ☰ : quatre thèmes ; un thème ouvre sa liste (#reglages/g-<thème>), « Moi » ouvre le profil, la pastille de mise à jour marque Treadtrek', async () => {
  const e = await setup(); bindRegNav(); showReg('');
  assert.equal(e.el('rthemes').hidden, false); for (const g of GROUPS) assert.equal(e.el('rg-' + g).hidden, true);
  click(e, {rg: 'marche'}); assert.equal(location.hash, '#reglages/g-marche'); assert.equal(e.el('rthemes').hidden, true); assert.equal(e.el('rg-marche').hidden, false); assert.equal(e.el('rg-appli').hidden, true);
  click(e, {rp: 'coach'}); assert.equal(e.el('rmenu').hidden, true); assert.equal(e.el('rp-coach').hidden, false);
  showReg('g-inconnu'); assert.equal(e.el('rthemes').hidden, false);
  set.seenV = '0.0.1'; ctx.hist = [{at: 1}]; showReg(''); assert.equal(e.el('rowtreadtrek').classList.contains('fresh'), true);
  set.seenV = APP_V; ctx.hist = []; showReg(''); assert.equal(e.el('rowtreadtrek').classList.contains('fresh'), false); done();
});
