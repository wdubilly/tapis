import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { Chr, Server, svc, dv, dv16 } from './helpers/bt.js';
import { FTMS } from '../src/ftms.js';
import { live } from '../src/live.js';
import { set } from '../src/store.js';
import { logEl } from '../src/log.js';

const full = () => { const c = {cp: new Chr(0x2ad9), data: new Chr(0x2acd), st: new Chr(0x2ada), sp: new Chr(0x2ad4), inc: new Chr(0x2ad5)};
  c.sp.val = dv16(100, 1200, 10); c.inc.val = dv16(0, 150, 10); return c; };
const server = c => new Server([svc(0x1826, {0x2ad9: c.cp, 0x2acd: c.data, 0x2ada: c.st, 0x2ad4: c.sp, 0x2ad5: c.inc})]);

test('init : prend le contrôle, écoute les réponses, les données et le statut, lit les plages', async () => {
  await setup(); const c = full(); await FTMS.init(server(c));
  assert.deepEqual(c.cp.writes, [['r', [0]]]); assert.ok(c.data.started && c.st.started);
  c.cp.emit(dv(0x80, 0x07, 0x01)); c.cp.emit(dv(0x80, 0x02, 0x09)); c.st.emit(dv(1, 2));
  const log = logEl().textContent; assert.match(log, /op 0x7 : OK/); assert.match(log, /op 0x2 : 9/); assert.match(log, /← statut 01 02/);
  assert.match(log, /Plage vitesse : 1 → 12 pas 0.1/); assert.match(log, /Plage inclinaison : 0 → 15 pas 1/); done();
});
test('init : sans données, statut ni plages, continue quand même', async () => {
  await setup(); const cp = new Chr(0x2ad9); await FTMS.init(new Server([svc(0x1826, {0x2ad9: cp})]));
  assert.match(logEl().textContent, /Pas de données tapis : absente/); assert.deepEqual(cp.writes, [['r', [0]]]); done();
});
test('commandes : démarrer, arrêter, pause, vitesse, pente', async () => {
  await setup(); const c = full(); await FTMS.init(server(c)); c.cp.writes.length = 0;
  await FTMS.start(); await FTMS.stop(); await FTMS.pause(); await FTMS.setSpeed(4.5); await FTMS.setIncline(12.5); await FTMS.setIncline(-1);
  assert.deepEqual(c.cp.writes.map(w => w[1]), [[0], [7], [8, 1], [8, 2], [2, 194, 1], [3, 125, 0], [3, 246, 255]]); done();
});
test('une erreur d\'écriture est journalisée sans bloquer la suite', async () => {
  await setup(); const c = full(); await FTMS.init(server(c)); c.cp.failWrite = true; await FTMS.stop();
  assert.match(logEl().textContent, /Erreur écriture : écriture refusée/); c.cp.failWrite = false; await FTMS.stop(); assert.deepEqual(c.cp.writes.at(-1)[1], [8, 1]); done();
});
const frame = (flags, ...rest) => { const b = [flags & 255, flags >> 8, ...rest]; return dv(...b); };
test('parse : tous les champs, dont la distance, la pente et le pouls', async () => {
  await setup(); set.diag = true;
  const parts = [[0, 0], [0, 0], [0xe8, 3, 0], [0xf4, 1], [0, 0], [0, 0, 0, 0], [0], [0], [0, 0, 0, 0, 0], [0x5a]];   // vitesse, moy., distance, pente, rampe, dénivelé, allures, énergie, pouls
  FTMS.parse(frame(0x1fe, ...parts.flat()));
  assert.equal(live.speed, 0); assert.equal(live.dist, 1); assert.equal(live.incline, 50); assert.equal(live.hrT, 90); done();
});
test('parse : vitesse seule, sans pouls ni champs optionnels', async () => {
  await setup(); FTMS.parse(frame(0x0000, 0x2c, 0x01)); assert.equal(live.speed, 3);
  FTMS.parse(frame(0x0100, 0x2c, 0x01)); assert.equal(live.hrT, null);       // pouls annoncé mais trame trop courte
  const before = live.speed; FTMS.parse(frame(0x0001)); assert.equal(live.speed, before); done();
});
test('parse : écoute des données via la caractéristique', async () => {
  await setup(); const c = full(); await FTMS.init(server(c)); c.data.emit(frame(0x0000, 0x90, 0x01)); assert.equal(live.speed, 4); await flush(); done();
});
test('tapis sans pente motorisée : consigne de pente absente des fonctions, ou plage nulle → aucune commande de pente', async () => {
  await setup(); const feat = bits => { const d = new DataView(new ArrayBuffer(8)); d.setUint32(4, bits, true); return d; };
  const run = async (bits, inc = [0, 150, 10]) => { const c = full(); c.inc.val = dv16(...inc); const f = new Chr(0x2acc); if (bits !== null) f.val = feat(bits);
    await FTMS.init(new Server([svc(0x1826, {0x2ad9: c.cp, 0x2acd: c.data, 0x2ada: c.st, 0x2ad4: c.sp, 0x2ad5: c.inc, ...(bits === null ? {} : {0x2acc: f})})])); return c; };
  let c = await run(0b11); assert.equal(FTMS.noIncline, false); await FTMS.setIncline(5); assert.equal(c.cp.writes.at(-1)[1][0], 3);
  c = await run(0b01); assert.equal(FTMS.noIncline, true); const n = c.cp.writes.length; await FTMS.setIncline(5); assert.equal(c.cp.writes.length, n); assert.match(logEl().textContent, /Pas de pente motorisée/);
  c = await run(0b11, [0, 0, 10]); assert.equal(FTMS.noIncline, true);
  c = await run(null); assert.equal(FTMS.noIncline, false); done();
});
test('parse : énergie dépensée et temps écoulé selon le tapis ; 0xFFFF : énergie inconnue', async () => {
  await setup();   // drapeaux : énergie (128), pouls (256), équivalent métabolique (512), temps écoulé (1024)
  FTMS.parse(frame(0x780, 0x2c, 0x01, 0x8c, 0, 0, 0, 0, 0x5a, 0x0a, 0x3c, 0x07)); assert.equal(live.kcal, 140); assert.equal(live.time, 1852); assert.equal(live.hrT, 90);
  FTMS.parse(frame(0x080, 0x2c, 0x01, 0xff, 0xff, 0, 0, 0)); assert.equal(live.kcal, null);
  live.time = null; FTMS.parse(frame(0x400, 0x2c, 0x01, 0x05)); assert.equal(live.time, null, 'trame coupée : rien'); done();
});
