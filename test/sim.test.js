import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { SIM } from '../src/sim.js';
import { live } from '../src/live.js';
import { logEl } from '../src/log.js';

test('le simulateur accélère par paliers vers la consigne et simule le pouls', async () => {
  await setup(); await SIM.init(); assert.equal(live.speed, 0); assert.equal(live.dist, null);
  SIM.start(); SIM.setSpeed(1); SIM.setIncline(1); tick(250); assert.equal(live.speed, 0.2); assert.equal(live.incline, 0.5);
  tick(2000); assert.equal(live.speed, 1); assert.equal(live.incline, 1); assert.equal(live.hrT, Math.round(68 + 9 + 2.6)); SIM.close(); done();
});
test('pause et arrêt ramènent la vitesse vers zéro, l\'arrêt remet la pente à zéro', async () => {
  await setup(); await SIM.init(); SIM.start(); SIM.setSpeed(0.4); tick(1000); SIM.pause(); tick(1000); assert.equal(live.speed, 0);
  SIM.setIncline(2); SIM.stop(); assert.equal(SIM.tgt.i, 0); assert.match(logEl().textContent, /SIM pause[\s\S]*SIM arrêt/); SIM.close(); done();
});
