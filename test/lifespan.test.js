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
test('LifeSpan : ouverture, vitesse demandée en continu et lue (unités + centièmes), démarrage, consigne, arrêt', async () => {
  await setup(); const tx = new Chr('tx', {write: true}), rx = new Chr('rx', {notify: true});
  await until(LIFESPAN.init(new Server([svc(0xfff0, {0xfff2: tx, 0xfff1: rx})]))); assert.deepEqual(frames(tx), L_OPEN);
  tx.writes.length = 0; await later(650); assert.deepEqual(frames(tx)[0], ASK_SPEED);
  rx.emit(dv(0xa1, 0x82, 4, 50)); assert.equal(live.speed, 4.5); assert.equal(live.incline, 0);
  rx.emit(dv(0xa1, 0x82)); assert.match(logEl().textContent, /← a1 82$/m);
  assert.deepEqual(speedFrame(5.25), [0xd0, 5, 25, 0, 0]); assert.deepEqual(speedFrame(40), [0xd0, 22, 0, 0, 0]); assert.deepEqual(speedFrame(-1), [0xd0, 0, 0, 0, 0]);
  tx.writes.length = 0; await until(LIFESPAN.start()); await until(LIFESPAN.setSpeed(3)); await until(LIFESPAN.setIncline(5)); await until(LIFESPAN.stop()); await until(LIFESPAN.pause());
  assert.deepEqual(frames(tx).filter(b => b[0] !== 0xa1), [L_START, speedFrame(3), L_STOP, L_STOP]);
  rx.emit(dv(0xe0, 0, 0, 0, 0)); assert.match(logEl().textContent, /← e0 00 00 00 00/); LIFESPAN.close();
  const t2 = new Chr('tx', {writeWithoutResponse: true}); await until(LIFESPAN.init(new Server([svc(0xfff0, {0xfff2: t2, 0xfff1: rx})]))); assert.equal(t2.writes[0][0], 'n'); LIFESPAN.close();
  const t3 = new Chr('tx', {write: true}); t3.failWrite = true; await until(LIFESPAN.init(new Server([svc(0xfff0, {0xfff2: t3, 0xfff1: rx})]))); assert.match(logEl().textContent, /Erreur écriture/); LIFESPAN.close(); done();
});
