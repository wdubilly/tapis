import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { THANKS_AFTER, THANKS_EVERY_MS, bindThanks, thanksHtml } from '../src/thanks.js';

const hist = n => Array.from({length: n}, () => ({done: true}));
const URL = 'https://ko-fi.com/x';
test('merci de fin de séance : à partir de la 5e séance terminée, une fois par mois au plus, jamais sans page de dons', async () => {
  const e = await setup(); const now = Date.now();
  assert.equal(thanksHtml([...hist(THANKS_AFTER - 1), {done: false}], now, URL), '');   // 4 terminées : trop tôt
  assert.equal(thanksHtml(hist(9), now, ''), '');   // pas de page de dons configurée
  const h = thanksHtml(hist(THANKS_AFTER), now, URL); assert.match(h, /Tu as aimé ta marche/); assert.match(h, /href="https:\/\/ko-fi\.com\/x"/);
  assert.equal(thanksHtml(hist(9), now + THANKS_EVERY_MS - 1, URL), '');   // déjà montré ce mois-ci
  assert.match(thanksHtml(hist(9), now + THANKS_EVERY_MS, URL), /id="thanks"/);
  assert.match(thanksHtml(hist(9), now + 9 * THANKS_EVERY_MS), /ko-fi\.com/);   // page de dons de la configuration
  assert.ok(JSON.parse(e.storage.getItem('tapis.don')).at > now); done();
});
test('merci : « Soutenir » ou « Ne plus afficher », et il ne revient plus ; sans merci affiché, rien à lier', async () => {
  const e = await setup(); bindThanks(); e.el('dongo').onclick(); assert.equal(JSON.parse(e.storage.getItem('tapis.don')).never, true);
  assert.equal(thanksHtml(hist(20), Date.now() + 99 * THANKS_EVERY_MS, URL), '');
  e.storage.removeItem('tapis.don'); bindThanks(); e.el('donno').onclick(); assert.equal(e.el('thanks').hidden, true); assert.equal(JSON.parse(e.storage.getItem('tapis.don')).never, true);
  e.el('donno').onclick = null; e.doc.getElementById = () => null; bindThanks(); done();
});
