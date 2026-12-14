import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { L } from '../src/i18n.js';
import { LOYAL_SPAN_MS, THANKS_AFTER, THANKS_EVERY_MS, bindThanks, loyal, pride, thanksHtml } from '../src/thanks.js';

const D = 86400e3, T0 = Date.UTC(2026, 0, 5, 10);
// n séances terminées, la plus récente en tête, une tous les `gap` ms, de `km` chacune
const hist = (n, {gap = 2 * D, km = 2} = {}) => Array.from({length: n}, (_, i) => ({at: T0 - i * gap, done: true, km}));
const URL = 'https://ko-fi.com/x', NOW = T0 + 1000;

test('fidèle : 3 jours de marche différents sur 2 semaines au moins', () => {
  assert.equal(loyal(hist(9, {gap: 3600e3})), false);   // 9 séances le même jour
  assert.equal(loyal(hist(3, {gap: 5 * D})), false);    // 3 jours, mais sur 10 jours seulement
  assert.equal(loyal(hist(3, {gap: 7 * D})), true);
  assert.equal(loyal([{at: T0}, {at: T0 - LOYAL_SPAN_MS}, {}]), false);   // séance sans date ignorée : 2 jours
});
test('fierté : cap de distance franchi par la dernière séance, ou record de distance', () => {
  assert.equal(pride(hist(10, {km: 5})), 'Bravo, 50 km avec Treadtrek !');   // 45 → 50 km
  assert.equal(pride(hist(11, {km: 5})), '');                                // 50 → 55 km : cap déjà passé
  assert.equal(pride([{km: 6}, ...hist(4, {km: 1})]), 'Bravo, ta plus longue marche avec Treadtrek !');
  assert.equal(pride([{km: 6}, ...hist(3, {km: 1})]), '');                   // trop peu de séances pour parler de record
  assert.equal(pride([{}, {km: 1}, {}, {}, {}]), ''); assert.equal(pride([]), '');
  assert.match(pride([{km: 6}, {}, ...hist(3, {km: 1})]), /plus longue/);   // séance sans distance : comptée 0
});
test('quand demander : fidèle, moment de fierté ou 10 séances, au plus tous les 75 jours, jamais sans page de dons', async () => {
  await setup();
  assert.equal(thanksHtml(hist(9, {gap: 3600e3, km: 1}), NOW, URL), '');            // pas fidèle
  assert.equal(thanksHtml(hist(THANKS_AFTER - 1, {gap: 7 * D, km: 1}), NOW, URL), '');   // fidèle, ni fierté ni 10 séances
  assert.equal(thanksHtml(hist(12, {gap: 7 * D, km: 1}), NOW, ''), '');             // pas de page de dons
  const h = thanksHtml(hist(THANKS_AFTER, {gap: 7 * D, km: 1}), NOW, URL);
  assert.match(h, /Treadtrek te plaît \?/); assert.doesNotMatch(h, /Bravo/); assert.match(h, /href="https:\/\/ko-fi\.com\/x"/); assert.match(h, /href="contact\.html"/);
  assert.equal(thanksHtml(hist(12, {gap: 7 * D, km: 1}), NOW + THANKS_EVERY_MS - 1, URL), '');   // déjà demandé
  assert.match(thanksHtml(hist(10, {gap: 7 * D, km: 5}), NOW + THANKS_EVERY_MS, URL), /Bravo, 50 km avec Treadtrek ! Treadtrek te plaît/);
  L.lang = 'en'; assert.match(thanksHtml(hist(12, {gap: 7 * D}), NOW + 9 * THANKS_EVERY_MS), /ko-fi\.com\/treadtrek.*en\/contact\.html/s); L.lang = 'fr'; done();
});
test('en deux temps : Oui → soutenir, Bof → écrire ; Soutenir → merci une fois, puis plus rien', async () => {
  const e = await setup(); const get = e.doc.getElementById; e.doc.getElementById = () => null; bindThanks(); e.doc.getElementById = get;   // sans message affiché : rien à lier
  const st = () => JSON.parse(e.storage.getItem('tapis.don'));
  e.el('donask'); bindThanks(); e.el('donyes').onclick(); assert.equal(e.el('donask').hidden, true); assert.equal(e.el('donup').hidden, false);
  e.el('donmeh').onclick(); assert.equal(e.el('donfix').hidden, false);
  e.el('donno').onclick(); assert.equal(e.el('thanks').hidden, true); assert.equal(st().never, true); assert.equal(st().gave, undefined);
  assert.equal(thanksHtml(hist(20, {gap: 7 * D}), NOW + 99 * THANKS_EVERY_MS, URL), '');   // « Ne plus afficher »
  e.storage.removeItem('tapis.don'); e.el('dongo').onclick(); assert.deepEqual(st(), {never: true, gave: true});
  assert.match(thanksHtml([], NOW, URL), /Merci pour ton soutien/); assert.equal(st().thanked, true);
  assert.equal(thanksHtml(hist(20, {gap: 7 * D}), NOW + 99 * THANKS_EVERY_MS, URL), ''); done();
});
