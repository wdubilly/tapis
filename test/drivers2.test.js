import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { Chr, Server, svc, dv } from './helpers/bt.js';
import { named } from './helpers/devs.js';
import { until, uart } from './helpers/drivers.js';
import { SOLE, OPEN, POLL, START, STOP, STEP, STALE_MS } from '../src/sole.js';
import { R2, TABLES, encode, decode, readable, props } from '../src/walkingpad-r2.js';
import { PROPRIO } from '../src/proprio.js';
import { live } from '../src/live.js';
import { logEl } from '../src/log.js';

const later = ms => until(new Promise(r => setTimeout(r, ms)));
const state = (kmh, pct, hr = 0) => { const b = Array(18).fill(0); b[10] = kmh * 10; b[11] = pct; b[9] = hr; return dv(...b); };
test('Sole : ouverture, interrogation, état (vitesse, pente, pouls), démarrage et arrêt', async () => {
  await setup(); const {tx, rx, srv} = uart(); await until(SOLE.init(srv));
  assert.deepEqual(tx.writes.slice(0, OPEN.length).map(w => w[1]), OPEN);
  rx.emit(state(3, 2, 110)); assert.equal(live.speed, 3); assert.equal(live.incline, 2); assert.equal(live.hrT, 110);
  rx.emit(dv(0x5b, 0x02, 0x03, 0x06, 0x5d)); assert.match(logEl().textContent, /← 5b 02 03 06 5d/i);
  tx.writes.length = 0; await later(350); assert.ok(tx.writes.some(w => String(w[1]) === String(POLL)));
  tx.writes.length = 0; await until(SOLE.start()); assert.deepEqual(tx.writes.map(w => w[1]).filter(b => b[2] === 3 || b[3] === 0x40), START);
  tx.writes.length = 0; await until(SOLE.stop()); assert.deepEqual(tx.writes.map(w => w[1]).filter(b => b[2] === 3 || b[3] === 0x32), STOP);
  tx.writes.length = 0; await until(SOLE.pause()); assert.ok(tx.writes.length >= STOP.length); SOLE.close(); done();
});
test('Sole : crans vers la consigne (vitesse d\'abord, puis pente), un seul par état reçu, jamais sur un état ancien', async () => {
  await setup(); const {tx, rx, srv} = uart(); await until(SOLE.init(srv)); SOLE.close();
  const one = async () => { tx.writes.length = 0; SOLE.step(); await until(SOLE.q); return tx.writes.map(w => String(w[1])); };
  await SOLE.setSpeed(30); await SOLE.setIncline(4.4); rx.emit(state(3, 2)); assert.deepEqual(await one(), [String(STEP.sUp)]);
  assert.deepEqual(await one(), []);   // pas de nouvel état depuis ce cran : on attend
  rx.emit(state(22, 2)); assert.deepEqual(await one(), [String(STEP.iUp)]);   // vitesse atteinte (bornée à 22) : la pente
  await SOLE.setSpeed(1); rx.emit(state(22, 2)); assert.deepEqual(await one(), [String(STEP.sDn)]);
  await SOLE.setSpeed(22); await SOLE.setIncline(-3); rx.emit(state(22, 2)); assert.deepEqual(await one(), [String(STEP.iDn)]);
  await SOLE.setIncline(2); rx.emit(state(22, 2)); assert.deepEqual(await one(), []);   // consigne atteinte
  await SOLE.setSpeed(5); rx.emit(state(22, 2)); tick(STALE_MS + 100); assert.deepEqual(await one(), []);   // état trop ancien : rien
  done();
});
test('Sole : écriture sans réponse, écriture refusée journalisée', async () => {
  await setup(); const a = uart(new Chr('tx', {writeWithoutResponse: true})); await until(SOLE.init(a.srv)); assert.equal(a.tx.writes[0][0], 'n'); SOLE.close();
  const t2 = new Chr('tx', {write: true}); t2.failWrite = true; await until(SOLE.init(uart(t2).srv)); assert.match(logEl().textContent, /Erreur écriture/); SOLE.close(); done();
});

const R = (p, x) => p + '-0000-1000-8000-00805f9b34fb';
const r2 = (pre = '0000', svcPre = '0000') => { const tx = new Chr('tx', {writeWithoutResponse: true}), rx = new Chr('rx', {notify: true});
  return {tx, rx, srv: new Server([named(R(svcPre + '1234'), 1, {[R(pre + 'fed7')]: tx, [R(pre + 'fed8')]: rx})])}; };
const said = (tx, table) => { const all = tx.writes.flatMap(w => w[1]), out = []; let cur = [];
  for (const b of all) { cur.push(b); if (b === 13) { out.push(decode(new Uint8Array(cur), table)); cur = []; } } return out; };
test('R2 : codage base64 + table, paquets de 16 octets, ouverture, démarrage, vitesse, arrêt', async () => {
  await setup(); assert.equal(decode(encode('props runState 1', TABLES[2]), TABLES[2]), 'props runState 1'); assert.equal(decode(new Uint8Array([0xff, 13]), TABLES[0]), '');
  assert.ok(readable('props CurrentSpeed 3.5')); assert.ok(!readable('props ;urr')); assert.deepEqual(props('props a 1 b 2.5'), {a: 1, b: 2.5});
  const {tx, srv} = r2(); await until(R2.init(srv)); assert.ok(tx.writes.every(w => w[1].length <= 16));
  assert.deepEqual(said(tx, TABLES[0]).slice(0, 3), ['', 'shake', 'net']);
  tx.writes.length = 0; await until(R2.start()); await until(R2.setSpeed(4.26)); await until(R2.setSpeed(40)); await until(R2.setIncline(5)); await until(R2.stop()); await until(R2.pause());
  assert.deepEqual(said(tx, TABLES[0]), ['props ControlMode 1', 'props runState 1', 'props CurrentSpeed 4.3', 'props CurrentSpeed 22', 'props runState 0', 'props runState 0']);
  R2.close(); done();
});
test('R2 : état recollé jusqu\'à 0x0D, table du modèle reconnue, message illisible journalisé, autres services', async () => {
  await setup(); const {rx, srv} = r2('0002', '0002'); await until(R2.init(srv, 'KS-NACH-X21C'));
  const m = encode('props CurrentSpeed 3.5 runState 1', TABLES[4]); rx.emit(dv(...m.slice(0, 10))); rx.emit(dv(...m.slice(10)));
  assert.equal(live.speed, 3.5); assert.equal(R2.table, TABLES[4]);
  rx.emit(dv(...encode('props runState 0', TABLES[4]))); assert.equal(live.speed, 3.5);
  rx.emit(dv(0x21, 13)); assert.match(logEl().textContent, /←/);
  const b = r2('0001', '0001'); await until(R2.init(b.srv, 'KS-NACH-MXG-1')); assert.equal(R2.table, TABLES[6]);
  await assert.rejects(() => R2.init(new Server([svc(0xaaaa, {})])), /introuvable/);
  const f = r2(); f.tx.writeValueWithoutResponse = async () => { throw new Error('refus'); }; await until(R2.init(f.srv)); assert.match(logEl().textContent, /Erreur écriture/); done();
});
test('FitShow : le pilote 0xFFF0 accepte aussi les services 0xFFE0 et 0xAE00 ; sans aucun des trois, échoue', async () => {
  await setup(); const tx = new Chr('tx', {write: true}), rx = new Chr('rx', {notify: true});
  await PROPRIO.init(new Server([svc(0xffe0, {a: tx, b: rx})])); assert.ok(rx.started); PROPRIO.close();
  await assert.rejects(() => PROPRIO.init(new Server([svc(0xaaaa, {})])), /introuvable/); done();
});
