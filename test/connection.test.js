import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { device, ftmsSvc, propSvc, infoSvc, withBt, named, U } from './helpers/devs.js';
import { setConn, connect } from '../src/connection.js';
import { ctx } from '../src/store.js';
import { FTMS } from '../src/ftms.js';
import { PROPRIO } from '../src/proprio.js';
import { logEl } from '../src/log.js';

test('setConn : points de couleur et boutons', async () => {
  const e = await setup();
  setConn('', 'Connecter le tapis'); assert.equal(e.el('cdot').className, 'dot '); assert.equal(e.el('bdisc').disabled, true); assert.equal(e.el('bconn').disabled, false);
  setConn('on', 'Tapis'); assert.equal(e.el('cstat').textContent, 'Tapis'); assert.equal(e.el('cstat').title, 'Voir le tapis'); assert.equal(e.el('bdisc').disabled, false); assert.equal(e.el('bconn').disabled, true); assert.equal(e.el('bsim').disabled, true);
  const f = await setup({bluetooth: false}); setConn('', 'x'); assert.equal(f.el('bconn').disabled, true); done();
});
test('connexion à un tapis FTMS : services, infos de l\'appareil, protocole', async () => {
  const e = await setup(); const d = withBt(e, device('KT', ftmsSvc(), infoSvc())); await connect();
  assert.equal(ctx.dev, FTMS); assert.equal(ctx.btDevice, d); assert.equal(e.el('cstat').textContent, 'KT'); assert.match(e.el('svcs').innerHTML, /FTMS ✓/);
  assert.match(e.el('proto').innerHTML, /FTMS \(standard\)/); const log = logEl().textContent;
  assert.match(log, /Appareil : KT/); assert.match(log, /Fabricant : ACME/); assert.match(log, /Modèle : T1/); assert.match(log, /Firmware : v2/); assert.doesNotMatch(log, /Matériel/); done();
});
test('connexion à un tapis au protocole propriétaire, sans nom ni service d\'infos', async () => {
  const e = await setup(); withBt(e, device('', propSvc())); await connect();
  assert.equal(ctx.dev, PROPRIO); assert.equal(e.el('cstat').textContent, 'Tapis'); assert.match(e.el('svcs').innerHTML, /propriétaire/); assert.match(logEl().textContent, /\(sans nom\)/);
  PROPRIO.close(); done();
});
test('appareil inconnu : message, puis déconnexion volontaire', async () => {
  const e = await setup(); const d = withBt(e, device('Autre', named('0000aaaa-0000-1000-8000-00805f9b34fb', 0xaaaa, {}))); await connect();
  assert.match(e.el('proto').innerHTML, /Aucun protocole connu/); assert.equal(ctx.dev, null); assert.equal(d.gatt.connected, false); assert.equal(e.el('cstat').textContent, 'Connecter le tapis');
  assert.match(e.el('svcs').innerHTML, /0000aaaa/); done();
});
test('échec du choix ou de la connexion : journalisé, état « Non connecté »', async () => {
  const e = await setup(); await connect(); assert.match(logEl().textContent, /Échec : Aucun appareil/);
  const d = withBt(e, device('KT', ftmsSvc())); d.failConnect = true; await connect(); assert.match(logEl().textContent, /Échec : connexion refusée/);
  assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); assert.equal(U.ftms.length, 36);
  // Une connexion refusée suggère que le tapis est occupé ailleurs ; annuler le choix de l'appareil ne dit rien.
  assert.match(e.el('proto').innerHTML, /Connexion refusée/);
  e.el('proto').innerHTML = ''; navigator.bluetooth.requestDevice = async () => { throw Object.assign(new Error('User cancelled'), {name: 'NotFoundError'}); };
  await connect(); assert.equal(e.el('proto').innerHTML, ''); done();
});
test('tapis déjà piloté ailleurs : le refus de « prendre la main » est affiché, même s\'il arrive avant le protocole', async () => {
  const e = await setup(); withBt(e, device('KT', ftmsSvc())); await connect();
  const refused = new DataView(Uint8Array.from([0x80, 0x00, 0x05]).buffer);
  FTMS.cp.emit(refused); assert.match(e.el('proto').innerHTML, /FTMS \(standard\)/); assert.match(e.el('proto').innerHTML, /déjà piloté/);
  FTMS.cp.emit(new DataView(Uint8Array.from([0x80, 0x07, 0x05]).buffer)); assert.equal((e.el('proto').innerHTML.match(/déjà piloté/g) || []).length, 1);
  // Reçu pendant la connexion, avant l'affichage du protocole : il est remis après lui.
  const init = FTMS.init; FTMS.init = async function (server) { await init.call(this, server); this.onRefused(); };
  e.el('proto').innerHTML = ''; await connect(); FTMS.init = init;
  assert.match(e.el('proto').innerHTML, /FTMS \(standard\).*déjà piloté/s); done();
});
test('tapis connu : retenu à la première connexion, rejoint ensuite sans liste ; absent, la liste revient', async () => {
  const e = await setup(); const d = withBt(e, device('KT', ftmsSvc())); d.id = 'abc'; await connect();
  assert.deepEqual(JSON.parse(e.storage.getItem('tapis.known')), {id: 'abc', name: 'KT'});
  let asked = 0; e.nav.bluetooth.requestDevice = async () => { asked++; return d; }; e.nav.bluetooth.getDevices = async () => [d];
  await connect(); assert.equal(asked, 0); assert.equal(ctx.btDevice, d);
  d.failConnect = true; const other = device('KT2', ftmsSvc()); other.id = 'xyz'; e.nav.bluetooth.requestDevice = async () => { asked++; return other; };
  await connect(); assert.equal(asked, 1); assert.equal(ctx.btDevice, other); assert.equal(JSON.parse(e.storage.getItem('tapis.known')).id, 'xyz');
  e.nav.bluetooth.getDevices = async () => { throw new Error('non permis'); }; other.failConnect = false; await connect(); assert.equal(asked, 2);
  e.storage.setItem('tapis.known', JSON.stringify({id: 'zzz'})); e.nav.bluetooth.getDevices = async () => [d]; await connect(); assert.equal(asked, 3); done();
});
test('appareil au protocole inconnu : jamais retenu comme tapis connu', async () => {
  const e = await setup(); const d = withBt(e, device('Autre', named('0000aaaa-0000-1000-8000-00805f9b34fb', 0xaaaa, {}))); d.id = 'q'; await connect();
  assert.equal(e.storage.getItem('tapis.known'), null); done();
});
