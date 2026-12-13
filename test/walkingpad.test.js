import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, flush, done } from './helpers/setup.js';
import { Chr, Server, svc, dv } from './helpers/bt.js';
import { device, named, withBt } from './helpers/devs.js';
import { WALKINGPAD as W, WP_SVC, GAP_MS, SETTLE_MS, frame } from '../src/walkingpad.js';
import { connect } from '../src/connection.js';
import { checks, diagnose } from '../src/diag.js';
import { live } from '../src/live.js';
import { ctx, set } from '../src/store.js';
import { logEl } from '../src/log.js';

const FE = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';
const pad = (tx = new Chr('tx', {write: true}), rx = new Chr('rx', {notify: true})) => ({tx, rx, s: named(WP_SVC, 0xfe00, {[FE('fe01')]: rx, [FE('fe02')]: tx})});
const sent = tx => tx.writes.map(w => w[1].slice(2, 4));
// la file attend 700 ms après chaque commande, et 1,5 s entre deux étapes d'un démarrage ou d'un arrêt
const run = async ms => { for (let t = 0; t < ms; t += 100) { tick(100); await flush(); } };
// avance l'horloge jusqu'à ce que l'opération soit finie (les attentes ne démarrent qu'après quelques étapes asynchrones)
const until = async p => { let ok = false; p.then(() => { ok = true; }); for (let i = 0; i < 300 && !ok; i++) { tick(100); await flush(); } return p; };

test('trame : F7 A2 commande valeur contrôle FD, contrôle = somme modulo 256', () => {
  assert.deepEqual([...frame(0, 0)], [0xf7, 0xa2, 0, 0, 0xa2, 0xfd]);
  assert.deepEqual([...frame(1, 20)], [247, 162, 1, 20, 183, 253]); assert.deepEqual([...frame(4, 1)], [247, 162, 4, 1, 167, 253]);
  assert.deepEqual([...frame(2, 1)], [247, 162, 2, 1, 165, 253]); assert.equal(frame(1, 200)[4], (162 + 1 + 200) % 256);
});
test('pilote : interroge l\'état, lit la vitesse, démarre (manuel puis bande), règle la vitesse, arrête (0 puis veille), sans pente', async () => {
  await setup(); set.diag = true; const {tx, rx, s} = pad(); await until(W.init(new Server([s])));
  assert.ok(rx.started); assert.deepEqual(sent(tx), [[0, 0]]);
  rx.emit(dv(0xf8, 0xa2, 1, 35, 1, 0, 0, 0)); assert.equal(live.speed, 3.5); assert.equal(live.incline, 0);
  rx.emit(dv(0xf8, 0xa7, 0)); assert.match(logEl().textContent, /← f8 a7 00/i);
  tx.writes.length = 0; await until(W.start()); assert.deepEqual(sent(tx).filter(x => x[0]), [[2, 1], [4, 1]]);
  tx.writes.length = 0; await until(W.setSpeed(4.26)); await until(W.setSpeed(-3)); await until(W.setSpeed(99));
  assert.deepEqual(sent(tx).filter(x => x[0]), [[1, 43], [1, 0], [1, 255]]);
  tx.writes.length = 0; await until(W.stop()); await until(W.pause()); await W.setIncline(8);
  assert.deepEqual(sent(tx).filter(x => x[0]), [[1, 0], [2, 2], [1, 0]]);
  tx.writes.length = 0; await run(GAP_MS * 2); assert.ok(sent(tx).some(x => x[0] === 0)); W.close(); done();   // interrogation continue
});
test('pilote : écriture sans réponse ; écriture refusée journalisée', async () => {
  await setup(); const t1 = new Chr('tx', {writeWithoutResponse: true}); let {s} = pad(t1); await until(W.init(new Server([s])));
  assert.equal(t1.writes[0][0], 'n'); W.close();
  const t2 = new Chr('tx', {write: true}); t2.failWrite = true; ({s} = pad(t2)); await until(W.init(new Server([s])));
  assert.match(logEl().textContent, /Erreur écriture/); W.close(); done();
});
test('connexion : un WalkingPad est piloté directement (pilote non encore validé : rappel du bouton d\'arrêt) ; test de compatibilité « partiel »', async () => {
  const e = await setup(); const {s} = pad(); const d = withBt(e, device('WalkingPad', s)); d.id = 'wp'; globalThis.fetch = async () => ({ok: true});
  await until(connect()); assert.equal(ctx.dev, W); assert.match(e.el('proto').innerHTML, /WalkingPad[\s\S]*bouton d'arrêt/);
  const c = await diagnose(async () => {}); assert.equal(c.verdict, 'partiel'); assert.ok(checks(c).some(([, l]) => /Pilote non encore validé : WalkingPad/.test(l)));
  W.close(); done();
});
