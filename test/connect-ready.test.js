import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush, tick } from './helpers/setup.js';
import { device, propSvc, withBt } from './helpers/devs.js';
import { connect, firstCheck } from '../src/connection.js';
import { toast } from '../src/toast.js';

test('premier contact avec un tapis utilisable : prêt, bilan, règles de sécurité et façons de marcher, sur des lignes séparées', async () => {
  const e = await setup(); const d = withBt(e, device('FS-1', propSvc())); d.id = 'fs'; await connect();
  globalThis.fetch = async () => ({ok: true});
  const p = firstCheck(d, async () => {}); await flush(); await flush();
  const txt = e.el('dlgt').textContent;
  assert.match(txt, /^« FS-1 » est connecté et prêt à l'emploi\.\n/); assert.match(txt, /partiellement compatible/);
  assert.match(txt, /Sécurité :\n• clé de sécurité/); assert.match(txt, /Pour commencer : onglet Marcher/);
  e.el('dlgok').onclick(); await p; done();
});
test('connexions suivantes : un message bref, qui s\'efface seul, au lieu d\'une fenêtre', async () => {
  const e = await setup(); const d = withBt(e, device('FS-1', propSvc())); d.id = 'fs';
  e.storage.setItem('tapis.known', JSON.stringify([{id: 'fs', name: 'FS-1'}]));
  e.nav.bluetooth.getDevices = async () => [d]; const p = connect(); await flush(); e.el('dlgok').onclick(); await p;
  assert.equal(e.el('toast').hidden, false); assert.equal(e.el('toast').textContent, '« FS-1 » connecté, prêt.');
  tick(2600); assert.equal(e.el('toast').hidden, true);
  toast('a', 100); toast('b', 100); tick(150); assert.equal(e.el('toast').textContent, 'b'); assert.equal(e.el('toast').hidden, true); done();
});
test('le même tapis revenu sous un autre identifiant : reconnu à son nom, ni nouveau test ni nouveau rapport', async () => {
  const e = await setup(); const d = withBt(e, device('FS-1', propSvc())); d.id = 'neuf';
  e.storage.setItem('tapis.known', JSON.stringify([{id: 'ancien', name: 'FS-1', bilan: 'compatible'}]));
  e.nav.bluetooth.requestDevice = async () => d; e.nav.bluetooth.getDevices = async () => [];
  await connect(); await flush(); assert.equal(e.el('toast').textContent, '« FS-1 » connecté, prêt.');
  assert.deepEqual(JSON.parse(e.storage.getItem('tapis.known')), [{id: 'neuf', name: 'FS-1', bilan: 'compatible'}]); done();
});
