import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import * as F from '../src/format.js';

test('esc protège le HTML', () => assert.equal(F.esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'));
test('fmt affiche mm:ss ou h:mm:ss, sans valeur négative', () => {
  assert.equal(F.fmt(0), '00:00'); assert.equal(F.fmt(59.6), '01:00'); assert.equal(F.fmt(3661), '1:01:01'); assert.equal(F.fmt(-5), '00:00');
});
test('nombres à la française', () => {
  assert.equal(F.n1(4), '4,0'); assert.equal(F.n0(4.56), '4,6'); assert.equal(F.nf(1234.4), '1 234');
});
test('hm : heures et minutes', () => { assert.equal(F.hm(4200), '1 h 10'); assert.equal(F.hm(90), '2 min'); });
test('sum ignore les valeurs absentes', () => assert.equal(F.sum([{a: 1}, {a: '2'}, {}], 'a'), 3));
test('sn lit les décimales à voix haute', () => { assert.equal(F.sn(4.5), '4 virgule 5'); assert.equal(F.sn(4), '4'); });
test('phrase décrit la vitesse et la pente', () => {
  assert.equal(F.phrase(4.5, 8), '4 virgule 5 kilomètres heure, pente 8 pour cent');
  assert.equal(F.phrase(4, 0), '4 kilomètres heure, sur le plat');
  assert.equal(F.phrase(4, 6, true), '4 kilomètres heure, la pente suit la rue');   // ville 3D : la rue donne la pente
});
test('minutes : durée parlée', () => {
  assert.equal(F.minutes(90), '1 minute 30 secondes'); assert.equal(F.minutes(120), '2 minutes'); assert.equal(F.minutes(45), '45 secondes');
  assert.equal(F.minutes(330), '5 minutes'); assert.equal(F.minutes(0), '');
});
test('hex accepte DataView, tableau d\'octets et tampon', () => {
  assert.equal(F.hex(new DataView(new Uint8Array([1, 255]).buffer)), '01 ff');
  assert.equal(F.hex(new Uint8Array([16])), '10');
  assert.equal(F.hex(new Uint8Array([7, 8, 9]).buffer), '07 08 09');
  assert.equal(F.hex(new Uint8Array([7, 8, 9]).subarray(1)), '08 09');
});
test('sleep attend la durée demandée', async () => {
  await setup(); let ok = false; F.sleep(100).then(() => { ok = true; });
  tick(99); await Promise.resolve(); assert.equal(ok, false); tick(1); await new Promise(r => setImmediate(r)); assert.equal(ok, true); done();
});
test('pick choisit selon le hasard', () => {
  const r = Math.random; Math.random = () => 0.99; assert.equal(F.pick(['a', 'b', 'c']), 'c'); Math.random = r;
});
test('newId produit des identifiants différents', () => assert.notEqual(F.newId(), F.newId()));
test('download crée un lien, clique, puis libère l\'adresse', async () => {
  const e = await setup(); const urls = [];
  const rev = URL.revokeObjectURL; URL.revokeObjectURL = u => urls.push(u);
  F.download('a.txt', 'x', 'text/plain');
  const a = e.doc.body.calls[0][1];
  assert.equal(a.download, 'a.txt'); assert.deepEqual(a.calls.map(c => c[0]), ['click', 'remove']);
  tick(2000); assert.equal(urls.length, 1); URL.revokeObjectURL = rev; done();
});
test('formateurs gardés : mêmes textes que toLocaleString, une date invalide reste « Invalid Date »', async () => {
  const { L } = await import('../src/i18n.js'), o = {day:'numeric', month:'short'}, at = Date.UTC(2026, 11, 27, 12);
  assert.equal(F.day(at, o), new Date(at).toLocaleDateString(L.loc, o));
  assert.equal(F.day(at, o), F.day(at, o));   // le formateur gardé resert
  assert.equal(F.day(NaN, o), 'Invalid Date');
  assert.equal(F.num(1234.5, {maximumFractionDigits:0}), (1234.5).toLocaleString(L.loc, {maximumFractionDigits:0}));
});
