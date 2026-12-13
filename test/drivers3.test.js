import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { Chr, Server, svc, dv } from './helpers/bt.js';
import { named } from './helpers/devs.js';
import { until } from './helpers/drivers.js';
import { driverFor } from '../src/drivers.js';
import { LIFESPAN, OPEN as L_OPEN, ASK_SPEED, START as L_START, STOP as L_STOP, speedFrame } from '../src/lifespan.js';
import { PAFERS, PAFERS_DRV as P, OPEN as P_OPEN, POLL as P_POLL, START as P_START, STOP as P_STOP, speedFrame as pSpeed, inclineFrame } from '../src/pafers.js';
import { PROPRIO } from '../src/proprio.js';
import { live } from '../src/live.js';
import { logEl } from '../src/log.js';

const std = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';
const later = ms => until(new Promise(r => setTimeout(r, ms)));
const frames = tx => tx.writes.map(w => w[1]);
test('choix : 0xFFF0 → FitShow, sauf LifeSpan à son nom ; Pafers à son service', () => {
  assert.equal(driverFor([std('fff0')], 'FS-1234'), PROPRIO); assert.equal(driverFor([std('fff0')], 'LIFESPAN-TR1200'), LIFESPAN);
  assert.equal(driverFor([std('fff0')], undefined), PROPRIO); assert.equal(driverFor([PAFERS], ''), P);
});
test('Pafers : ouverture, interrogation, état (vitesse, « 1 km/h » à l\'arrêt, pente), commandes bornées', async () => {
  await setup(); const tx = new Chr('tx', {write: true}), rx = new Chr('rx', {notify: true});
  const srv = new Server([named(PAFERS, 1, {'72d70002-501f-46f7-95f9-23846ee1aba3': tx, '72d70003-501f-46f7-95f9-23846ee1aba3': rx})]);
  await until(P.init(srv)); assert.deepEqual(frames(tx), P_OPEN);
  tx.writes.length = 0; await later(650); assert.deepEqual(frames(tx)[0], P_POLL);
  const st = Array(13).fill(0); st[9] = 4; st[10] = 30; st[11] = 3; rx.emit(dv(...st)); assert.equal(live.speed, 4.3); assert.equal(live.incline, 3);
  st[9] = 1; st[10] = 0; rx.emit(dv(...st)); assert.equal(live.speed, 0);
  rx.emit(dv(0x55, 0x09, 0x01, 0x01)); assert.match(logEl().textContent, /← 55 09 01 01/);
  assert.deepEqual(pSpeed(4.6), [0x55, 0x0f, 0x02, 5, 0]); assert.deepEqual(pSpeed(40)[3], 22); assert.deepEqual(pSpeed(-2)[3], 0);
  assert.deepEqual(inclineFrame(30)[3], 15); assert.deepEqual(inclineFrame(-1)[3], 0);
  tx.writes.length = 0; await until(P.start()); await until(P.setSpeed(4)); await until(P.setIncline(2)); await until(P.stop()); await until(P.pause());
  assert.deepEqual(frames(tx).filter(b => b[1] !== 0x0d), [P_START, pSpeed(4), inclineFrame(2), P_STOP, P_STOP]); P.close();
  const t2 = new Chr('tx', {writeWithoutResponse: true}); await until(P.init(new Server([named(PAFERS, 1, {'72d70002-501f-46f7-95f9-23846ee1aba3': t2, '72d70003-501f-46f7-95f9-23846ee1aba3': rx})])));
  assert.equal(t2.writes[0][0], 'n'); P.close();
  const t3 = new Chr('tx', {write: true}); t3.failWrite = true; await until(P.init(new Server([named(PAFERS, 1, {'72d70002-501f-46f7-95f9-23846ee1aba3': t3, '72d70003-501f-46f7-95f9-23846ee1aba3': rx})])));
  assert.match(logEl().textContent, /Erreur écriture/); P.close(); done();
});
