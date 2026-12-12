import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { shareApp, bindShare } from '../src/share.js';

const lieu = () => { location.origin = 'https://exemple.fr'; location.pathname = '/tapis/app'; };
test('partage : feuille de partage du téléphone, annulation sans message', async () => {
  const e = await setup(); lieu(); const sent = [];
  navigator.share = async d => { sent.push(d); }; bindShare(); await e.el('shareapp').onclick();
  assert.equal(sent[0].url, 'https://exemple.fr/tapis/'); assert.equal(sent[0].title, 'Treadtrek'); assert.equal(e.el('shappmsg').textContent, '');
  navigator.share = async () => { throw Object.assign(new Error('annulé'), {name: 'AbortError'}); }; await shareApp(); assert.equal(e.el('shappmsg').textContent, ''); assert.equal(navigator.clipboard.text, ''); delete navigator.share; done();
});
test('partage : sans feuille de partage ou si elle échoue, le lien est copié (ou affiché si la copie échoue)', async () => {
  const e = await setup(); lieu(); delete navigator.share;
  await shareApp(); assert.equal(navigator.clipboard.text, 'https://exemple.fr/tapis/'); assert.match(e.el('shappmsg').textContent, /Lien copié : https:\/\/exemple.fr\/tapis\//);
  navigator.clipboard.text = ''; navigator.share = async () => { throw new Error('refusé'); }; await shareApp(); assert.equal(navigator.clipboard.text, 'https://exemple.fr/tapis/');
  const f = await setup({clipFail: true}); lieu(); delete navigator.share; await shareApp(); assert.match(f.el('shappmsg').textContent, /Copie impossible/); done();
});
