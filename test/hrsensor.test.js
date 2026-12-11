import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { Chr, dv, svc } from './helpers/bt.js';
import { device, withBt } from './helpers/devs.js';
import { hrStat, bindHrSensor } from '../src/hrsensor.js';
import { live, setHrT } from '../src/live.js';
import { ctx } from '../src/store.js';

const sensor = (name = 'Polar H10') => { const c = new Chr('hr'); const d = device(name, svc('heart_rate', {heart_rate_measurement: c})); return {c, d}; };
const reset = () => { ctx.hrDev = null; live.hrS = null; live.hrT = null; live.hrTAt = 0; };
test('hrStat : rien, pouls du tapis, capteur en attente, capteur avec valeur, sans nom', async () => {
  const e = await setup({bluetooth: false}); reset(); hrStat(); assert.equal(e.el('hstat').textContent, ''); assert.equal(e.el('hconn').disabled, true); assert.equal(e.el('hdisc').disabled, true);
  setHrT(88); hrStat(); assert.equal(e.el('hstat').textContent, 'Pouls du tapis : 88 bpm'); ctx.hrDev = {name: 'Polar'}; hrStat(); assert.equal(e.el('hstat').textContent, 'Polar · en attente…');
  live.hrS = 120; hrStat(); assert.equal(e.el('hstat').textContent, 'Polar · 120 bpm'); ctx.hrDev = {}; hrStat(); assert.match(e.el('hstat').textContent, /^Capteur · 120/); assert.equal(e.el('hdisc').disabled, false); reset(); done();
});
test('hrStat : bouton de connexion actif quand le Bluetooth existe', async () => {
  const e = await setup({bluetooth: {}}); reset(); hrStat(); assert.equal(e.el('hconn').disabled, false); done();
});
test('connexion d\'un capteur : notifications, formats 8 et 16 bits, valeurs aberrantes ignorées', async () => {
  const e = await setup(); reset(); const {c, d} = sensor(); withBt(e, d); bindHrSensor(); await e.el('hconn').onclick();
  assert.equal(ctx.hrDev, d); assert.equal(c.started, true); assert.match(e.el('log').textContent, /Capteur cardio : Polar H10/); assert.equal(e.el('hconn').disabled, true);
  c.emit(dv(0, 72)); assert.equal(live.hrS, 72); c.emit(dv(1, 0x2c, 0x01)); assert.equal(live.hrS, 72); c.emit(dv(1, 150, 0)); assert.equal(live.hrS, 150); c.emit(dv(0, 0)); assert.equal(live.hrS, 150); reset(); done();
});
test('capteur sans nom, puis déconnexion : état remis à zéro', async () => {
  const e = await setup(); reset(); const {d} = sensor(''); withBt(e, d); bindHrSensor(); await e.el('hconn').onclick(); assert.match(e.el('log').textContent, /\(sans nom\)/); live.hrS = 100;
  e.el('hdisc').onclick(); assert.equal(ctx.hrDev, null); assert.equal(live.hrS, null); assert.match(e.el('log').textContent, /Capteur cardio déconnecté/); e.el('hdisc').onclick(); done();
});
test('échec de connexion : journalisé, état inchangé', async () => {
  const e = await setup(); reset(); const {d} = sensor(); d.failConnect = true; withBt(e, d); bindHrSensor(); await e.el('hconn').onclick(); assert.equal(ctx.hrDev, null); assert.match(e.el('log').textContent, /Capteur cardio, échec : connexion refusée/); done();
});
test('l\'état est rafraîchi chaque seconde', async () => {
  const e = await setup(); reset(); bindHrSensor(); ctx.hrDev = {name: 'X'}; tick(1100); assert.equal(e.el('hstat').textContent, 'X · en attente…'); reset(); done();
});
