import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { Chr, Server, dv } from './helpers/bt.js';
import { named } from './helpers/devs.js';
import { until, uart } from './helpers/drivers.js';
import { driverFor, isSole } from '../src/drivers.js';
import { DOMYOS, OPEN, POLL, START, STOP, UART, sum, target } from '../src/domyos.js';
import { PROPRIO } from '../src/proprio.js';
import { R2 } from '../src/walkingpad-r2.js';
import { SOLE } from '../src/sole.js';
import { WALKINGPAD } from '../src/walkingpad.js';
import { live } from '../src/live.js';
import { set } from '../src/store.js';
import { logEl } from '../src/log.js';

const std = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';
test('choix du pilote : services et nom Bluetooth', () => {
  assert.equal(driverFor([std('fe00')], 'x'), WALKINGPAD); assert.equal(driverFor([std('1234')], 'x'), R2);
  assert.equal(driverFor([std('ffe0')], ''), PROPRIO); assert.equal(driverFor([std('ae00')], ''), PROPRIO);
  assert.equal(driverFor([UART], 'DOMYOS-TC-900'), DOMYOS); assert.equal(driverFor([UART], 'F80-1234'), SOLE); assert.equal(driverFor([UART], 'SPIRIT BT'), SOLE);
  assert.equal(driverFor([UART], 'Inconnu'), null); assert.equal(driverFor([UART], undefined), null); assert.equal(driverFor([std('aaaa')], 'x'), null);
  assert.equal(isSole(undefined), false); assert.equal(isSole('tt8 home'), true);
});
test('Domyos : contrôles par somme justes, consigne vitesse + pente sur 23 octets bornée', () => {
  for (const f of [...OPEN, POLL, STOP]) assert.equal(f.at(-1), sum(f.slice(0, -1)));
  assert.deepEqual(START.map(f => f.length), [20, 7, 20, 3, 20, 7]);
  const t = target(3.5, 2.3); assert.equal(t.length, 23); assert.deepEqual(t.slice(4, 6), [0, 35]); assert.deepEqual(t.slice(13, 15), [0, 25]); assert.equal(t[22], sum(t.slice(0, 22)));
  assert.deepEqual(target(30, -4).slice(4, 6), [0, 220]); assert.deepEqual(target(30, 40).slice(13, 15), [0, 200]);
});
test('Domyos : ouverture, interrogation, état recollé (vitesse, pente, pouls), démarrage, consignes, arrêt', async () => {
  await setup(); set.diag = true; const {tx, rx, srv} = uart(); await until(DOMYOS.init(srv));
  assert.deepEqual(tx.writes.slice(0, 7).map(w => w[1]), OPEN); assert.ok(rx.started);
  tx.writes.length = 0; await until(new Promise(r => setTimeout(r, 450))); assert.deepEqual(tx.writes[0][1], POLL);
  const st = Array(26).fill(0); st[0] = 0xf0; st[1] = 0xbc; st[2] = 0x04; st[3] = 0x06; st[7] = 42; st[18] = 120;   // pente 1030 → 3 %
  rx.emit(dv(...st.slice(0, 20))); await until(new Promise(r => setTimeout(r, 450)));   // entre deux paquets : pas de nouvelle interrogation
  rx.emit(dv(...st.slice(20))); assert.equal(live.speed, 4.2); assert.equal(live.incline, 3); assert.equal(live.hrT, 120);
  st[2] = 0xff; st[3] = 0xf0; rx.emit(dv(...st)); assert.equal(live.incline, 0.8); st[3] = 0xdc; rx.emit(dv(...st)); assert.equal(live.incline, 0);   // 65520 → 0,8 % ; 65500 → −1,2 %, ramené à 0
  st[1] = 0xdb; rx.emit(dv(...st.slice(0, 20))); rx.emit(dv(1, 2, 3)); assert.match(logEl().textContent, /← 01 02 03/i);
  rx.emit(dv(1, 2)); assert.match(logEl().textContent, /← 01 02/i);
  tx.writes.length = 0; await until(DOMYOS.setSpeed(5)); await until(DOMYOS.setIncline(4)); await until(DOMYOS.start());
  const w = tx.writes.map(x => x[1]).filter(b => b[0] === 0xf0 && b[1] === 0xad);   // consignes seules (sans les interrogations)
  assert.deepEqual(w[0], target(5, 0).slice(0, 20)); assert.deepEqual(w.at(-1), target(5, 4).slice(0, 20)); assert.deepEqual(w.at(-2), START[2]);
  tx.writes.length = 0; await until(DOMYOS.stop()); await until(DOMYOS.pause()); assert.deepEqual(tx.writes.map(x => x[1]).filter(b => b[1] === 0xc8), [STOP, STOP]);
  DOMYOS.close(); done();
});
test('Domyos : écriture sans réponse, écriture refusée journalisée', async () => {
  await setup(); const a = uart(new Chr('tx', {writeWithoutResponse: true})); await until(DOMYOS.init(a.srv)); assert.equal(a.tx.writes[0][0], 'n'); DOMYOS.close();
  const t2 = new Chr('tx', {write: true}); t2.failWrite = true; await until(DOMYOS.init(uart(t2).srv)); assert.match(logEl().textContent, /Erreur écriture/); DOMYOS.close(); done();
});
