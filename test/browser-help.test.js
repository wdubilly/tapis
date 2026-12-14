import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { browserFault, browserHelp, chromeLink } from '../src/browser-help.js';
import { connect } from '../src/connection.js';
import { runDiag } from '../src/bind-diag.js';

const lieu = () => { location.origin = 'https://treadtrek.netlify.app'; location.pathname = '/app'; location.search = ''; };
const answer = async (e, ok, p) => { await flush(); const txt = e.el('dlgt').textContent; e.el(ok ? 'dlgok' : 'dlgno').onclick(); await flush(); return txt; };
test('lien vers Chrome (Android) ; erreurs qui viennent du navigateur, pas du tapis', () => {
  assert.equal(chromeLink({host: 'treadtrek.netlify.app', pathname: '/app', search: '?a=1'}), 'intent://treadtrek.netlify.app/app?a=1#Intent;scheme=https;package=com.android.chrome;end');
  assert.ok(browserFault({name: 'NotSupportedError', message: ''})); assert.ok(browserFault({name: 'SecurityError'}));
  assert.ok(browserFault({name: 'NotFoundError', message: 'Bluetooth adapter not available.'})); assert.ok(browserFault({name: 'TypeError', message: 'Web Bluetooth API globally disabled.'}));
  assert.ok(!browserFault({name: 'NotFoundError', message: 'User cancelled the requestDevice() chooser.'})); assert.ok(!browserFault({name: 'AbortError'})); assert.ok(!browserFault({name: 'NetworkError', message: 'GATT Server is disconnected.'}));
});
test('Android sans Bluetooth (navigateur d\'un SMS) : « Ouvrir dans Chrome » rouvre la page dans Chrome ; « Plus tard » ne fait rien', async () => {
  const e = await setup({bluetooth: false, ua: 'Linux; Android 14 SamsungBrowser'}); lieu(); location.host = 'treadtrek.netlify.app';
  let p = browserHelp(); assert.match(await answer(e, true, p), /souvent celui qui s'ouvre depuis un SMS/); await p; assert.match(location.href, /^intent:\/\/treadtrek\.netlify\.app\/app#Intent/);
  location.href = 'avant'; p = browserHelp(); await answer(e, false, p); await p; assert.equal(location.href, 'avant'); done();
});
test('iPhone et ordinateur : copier le lien (ou l\'afficher si la copie échoue) ; « Plus tard » ne copie rien', async () => {
  const e = await setup({bluetooth: false, ua: 'iPhone Safari'}); lieu();
  let p = browserHelp(); assert.match(await answer(e, true, p), /Bluefy/); assert.match(await answer(e, true, p), /Lien copié : https:\/\/treadtrek\.netlify\.app\/app/); await p;
  assert.equal(navigator.clipboard.text, 'https://treadtrek.netlify.app/app');
  const f = await setup({bluetooth: false, ua: 'Windows Firefox', clipFail: true}); lieu();
  p = browserHelp(); assert.match(await answer(f, true, p), /Chrome ou Edge/); assert.match(await answer(f, true, p), /Le lien à ouvrir/); await p;
  p = browserHelp(); await answer(f, false, p); await p; done();
});
test('connexion bloquée par le navigateur : l\'explication au lieu de « tapis occupé » ; test de compatibilité sans Bluetooth : pas de bilan « incomplet »', async () => {
  const e = await setup({ua: 'Linux; Android 14'}); lieu();
  navigator.bluetooth = {requestDevice: async () => { throw Object.assign(new Error('Bluetooth adapter not available.'), {name: 'NotFoundError'}); }};
  const p = connect(); assert.match(await answer(e, false, p), /Ouvre Treadtrek dans Chrome/); await p; assert.doesNotMatch(e.el('proto').innerHTML, /Connexion refusée/);
  navigator.bluetooth = undefined; e.el('diagres').hidden = false; const q = runDiag(async () => {});
  assert.match(e.el('diagst').textContent, /ne gère pas le Bluetooth/); assert.equal(e.el('diagres').hidden, true); await answer(e, false, q); await q; done();
});
