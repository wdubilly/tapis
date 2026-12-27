import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { device, ftmsSvc, withBt } from './helpers/devs.js';
import { connect, onLost, reconnect, lostMsg, startSim, disconnect } from '../src/connection.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';
import { SIM } from '../src/sim.js';
import { logEl } from '../src/log.js';

const wait = async ms => { tick(ms); await flush(); };
const online = async e => { const d = withBt(e, device('KT', ftmsSvc())); await connect(); return d; };
test('lostMsg affiche ou cache l\'alerte', async () => {
  const e = await setup(); lostMsg('Oups'); assert.equal(e.el('lost').hidden, false); lostMsg(''); assert.equal(e.el('lost').hidden, true); done();
});
test('perte du tapis hors séance, puis reconnexion réussie', async () => {
  const e = await setup(); const d = await online(e); d.gatt.disconnect(); assert.equal(ctx.dev, null); assert.equal(e.el('cstat').textContent, 'Reconnexion… 1/8');
  await wait(1000); assert.match(logEl().textContent, /Reconnecté/); assert.equal(ctx.reconnecting, false); assert.equal(e.el('cstat').textContent, 'KT'); done();
});
test('perte du tapis pendant une séance : pause et alerte, puis tapis reconnecté', async () => {
  const e = await setup({voices: []}); const d = await online(e); globalThis.speechSynthesis.voices = [];
  Object.assign(run, {on: true, paused: false, prog: ctx.progs[0], t0: Date.now(), lastT: Date.now(), idx: 0}); live.speed = 3;
  d.gatt.disconnect(); assert.equal(run.paused, true); assert.match(e.el('lost').textContent, /Connexion au tapis perdue/); assert.equal(live.speed, null);
  await wait(1000); assert.match(e.el('lost').textContent, /Tapis reconnecté/); done();
});
test('huit essais ratés : abandon avec un message pendant la séance', async () => {
  const e = await setup(); const d = await online(e); run.on = true; run.paused = true; run.prog = ctx.progs[0]; d.failConnect = true; d.gatt.disconnect();
  for (const ms of [1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000]) await wait(ms);
  assert.match(logEl().textContent, /Reconnexion, essai 8 : connexion refusée/); assert.match(e.el('lost').textContent, /Impossible de se reconnecter/);
  assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); assert.equal(ctx.reconnecting, false); done();
});
test('huit essais ratés hors séance : pas de message d\'alerte', async () => {
  const e = await setup(); const d = await online(e); d.failConnect = true; d.gatt.disconnect();
  for (const ms of [1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000]) await wait(ms);
  assert.equal(e.el('lost').textContent, ''); assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); done();
});
test('reconnexion : une seule à la fois, et arrêt si l\'utilisateur déconnecte', async () => {
  const e = await setup(); await online(e); ctx.reconnecting = true; await reconnect(); assert.equal(e.el('cstat').textContent, 'KT'); ctx.reconnecting = false;
  const p = reconnect(); ctx.userDisc = true; await wait(1000); await p; assert.equal(e.el('cstat').textContent, 'Connecter le tapis');
  ctx.userDisc = false; ctx.btDevice = null; onLost(); assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); done();
});
test('l\'utilisateur déconnecte pendant l\'attente entre deux essais', async () => {
  const e = await setup(); await online(e); const p = reconnect(); await flush(); ctx.userDisc = true; await wait(1000); await p; assert.equal(ctx.userDisc, false); assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); done();
});
test('simulateur : démarrage puis déconnexion', async () => {
  const e = await setup(); const sent = []; globalThis.umami = {track: (n, x) => sent.push([n, x])}; await startSim(); delete globalThis.umami;
  assert.deepEqual(sent, [['tapis connecté', {protocole: 'simulateur'}]]); assert.equal(ctx.dev, SIM); assert.equal(e.el('cstat').textContent, 'Simulateur'); assert.match(e.el('proto').innerHTML, /simulateur/);
  disconnect(); assert.equal(ctx.dev, null); assert.equal(e.el('cstat').textContent, 'Connecter le tapis'); done();
});
test('tapis sans Bluetooth : le simulateur réglé à la main, annoncé comme tel ; la déconnexion le remet en simulateur', async () => {
  const e = await setup(); const sent = []; globalThis.umami = {track: (n, x) => sent.push([n, x])}; await startSim(true); delete globalThis.umami;
  assert.deepEqual(sent, [['tapis connecté', {protocole: 'sans Bluetooth'}]]); assert.equal(ctx.dev, SIM); assert.equal(SIM.manual, true); assert.equal(e.el('cstat').textContent, 'Tapis sans Bluetooth');
  assert.match(e.el('proto').innerHTML, /règle ton tapis à la main/); disconnect(); assert.equal(SIM.manual, false); done();
});
test('déconnexion d\'un vrai tapis : demande au tapis, ou simple remise à zéro', async () => {
  const e = await setup(); const d = await online(e); disconnect(); assert.equal(d.gatt.connected, false);
  await wait(1000);
  ctx.btDevice = device('x'); disconnect(); assert.equal(ctx.userDisc, false); assert.equal(e.el('cstat').textContent, 'Connecter le tapis');
  ctx.reconnecting = true; ctx.userDisc = false; disconnect(); assert.equal(ctx.userDisc, true); ctx.btDevice = null; disconnect(); done();
});
test('onLost : le protocole en cours est fermé', async () => {
  const e = await setup(); let closed = 0; ctx.dev = {close() { closed++; }}; ctx.userDisc = true; onLost(); assert.equal(closed, 1); assert.equal(ctx.dev, null); assert.ok(e); done();
});
