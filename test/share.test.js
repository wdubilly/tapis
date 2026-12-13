import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { shareApp, bindShare } from '../src/share.js';

const lieu = () => { location.origin = 'https://exemple.fr'; location.pathname = '/tapis/app'; };
test('partage : feuille de partage du téléphone, annulation sans message', async () => {
  const e = await setup(); lieu(); const sent = [];
  navigator.share = async d => { sent.push(d); }; bindShare(); await e.el('shareapp').onclick();
  assert.equal(sent[0].url, 'https://exemple.fr/tapis/'); assert.equal(sent[0].title, 'Treadtrek'); assert.ok(!e.el('dlg').open);
  navigator.share = async () => { throw Object.assign(new Error('annulé'), {name: 'AbortError'}); }; await shareApp(); assert.ok(!e.el('dlg').open); assert.equal(navigator.clipboard.text, ''); delete navigator.share; done();
});
test('partage : sans feuille de partage ou si elle échoue, le lien est copié (ou affiché si la copie échoue)', async () => {
  const e = await setup(); lieu(); delete navigator.share;
  const said = async (x) => { const p = shareApp(); await flush(); const m = x.el('dlgt').textContent; x.el('dlgok').onclick(); await p; return m; };
  assert.match(await said(e), /Lien copié : https:\/\/exemple.fr\/tapis\//); assert.equal(navigator.clipboard.text, 'https://exemple.fr/tapis/');
  navigator.clipboard.text = ''; navigator.share = async () => { throw new Error('refusé'); }; await said(e); assert.equal(navigator.clipboard.text, 'https://exemple.fr/tapis/');
  const f = await setup({clipFail: true}); lieu(); delete navigator.share; assert.match(await said(f), /Copie impossible/); done();
});
