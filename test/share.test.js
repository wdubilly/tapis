import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { shareApp, bindShare } from '../src/share.js';

test('partage : feuille de partage du téléphone, annulation sans message', async () => {
  const e = await setup(); location.origin = 'https://exemple.fr'; location.pathname = '/tapis/'; const sent = [];
  navigator.share = async d => { sent.push(d); }; bindShare(); await e.el('bshare').onclick();
  assert.equal(sent[0].url, 'https://exemple.fr/tapis/'); assert.equal(sent[0].title, 'Mon tapis'); assert.equal(e.el('shmsg').textContent, '');
  navigator.share = async () => { throw new Error('annulé'); }; await shareApp(); assert.equal(e.el('shmsg').textContent, ''); delete navigator.share; done();
});
test('partage : sans feuille de partage, le lien est copié (ou affiché si la copie échoue)', async () => {
  const e = await setup(); location.origin = 'https://exemple.fr'; location.pathname = '/tapis/'; delete navigator.share;
  await shareApp(); assert.equal(navigator.clipboard.text, 'https://exemple.fr/tapis/'); assert.match(e.el('shmsg').textContent, /Lien copié : https:\/\/exemple.fr\/tapis\//);
  const f = await setup({clipFail: true}); location.origin = 'https://exemple.fr'; location.pathname = '/tapis/'; delete navigator.share; await shareApp(); assert.match(f.el('shmsg').textContent, /Copie impossible/); done();
});
