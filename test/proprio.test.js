import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { Chr, Server, svc, dv } from './helpers/bt.js';
import { PROPRIO } from '../src/proprio.js';
import { live } from '../src/live.js';
import { set } from '../src/store.js';
import { logEl } from '../src/log.js';

const mk = (tx, rx) => new Server([svc(0xfff0, {a: tx, b: rx})]);
const ok = () => ({tx: new Chr('tx', {write: true}), rx: new Chr('rx', {notify: true})});
test('init : repère écriture et notifications, interroge toutes les 700 ms', async () => {
  await setup(); set.diag = true; const {tx, rx} = ok(); await PROPRIO.init(mk(tx, rx));
  assert.deepEqual(tx.writes[0], ['r', [2, 0x50, 0, 0x50, 3]]); assert.ok(rx.started);
  tick(700); await Promise.resolve(); await Promise.resolve(); assert.ok(tx.writes.some(w => w[1][1] === 0x51)); PROPRIO.close(); done();
});
test('init : sans caractéristique d\'écriture ou de notification, échoue', async () => {
  await setup(); await assert.rejects(() => PROPRIO.init(mk(new Chr('x', {}), new Chr('y', {notify: true}))), /introuvables/);
  await assert.rejects(() => PROPRIO.init(mk(new Chr('x', {write: true}), new Chr('y', {}))), /introuvables/); done();
});
test('écriture sans réponse, et erreur d\'écriture journalisée', async () => {
  await setup(); const tx = new Chr('tx', {writeWithoutResponse: true}), rx = new Chr('rx', {notify: true}); await PROPRIO.init(mk(tx, rx));
  assert.equal(tx.writes[0][0], 'n'); PROPRIO.close();
  const t2 = new Chr('t2', {write: true}); t2.failWrite = true; await PROPRIO.init(mk(t2, rx)); assert.match(logEl().textContent, /Erreur écriture/); PROPRIO.close(); done();
});
test('commandes : démarrer, arrêter, pause, vitesse et pente', async () => {
  await setup(); const {tx, rx} = ok(); await PROPRIO.init(mk(tx, rx)); tx.writes.length = 0;
  await PROPRIO.start(); await PROPRIO.stop(); await PROPRIO.pause(); await PROPRIO.setSpeed(4.5); await PROPRIO.setIncline(6.4);
  assert.deepEqual(tx.writes.map(w => w[1].slice(1, -2)), [[0x53, 1], [0x53, 3], [0x53, 3], [0x53, 2, 45, 0], [0x53, 2, 45, 6]]); PROPRIO.close(); done();
});
test('parse : état en marche, arrêté, pente négative, pouls, autre trame', async () => {
  await setup(); const {tx, rx} = ok(); await PROPRIO.init(mk(tx, rx)); set.diag = true;
  rx.emit(dv(2, 0x51, 3, 45, 0xfe, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0, 3)); assert.equal(live.speed, 4.5); assert.equal(live.incline, -2); assert.equal(live.hrT, 80);
  rx.emit(dv(2, 0x51, 3, 30, 5, 0)); assert.equal(live.speed, 3); assert.equal(live.incline, 5);
  rx.emit(dv(2, 0x51, 0, 30)); assert.equal(live.speed, 0);
  rx.emit(dv(2, 0x50, 1, 2)); assert.match(logEl().textContent, /← 02 50 01 02/); PROPRIO.close(); done();
});
