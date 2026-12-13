import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush, tick } from './helpers/setup.js';
import { Chr, dv, dv16 } from './helpers/bt.js';
import { device, named, propSvc, U, withBt } from './helpers/devs.js';
import { connect } from '../src/connection.js';
import { FTMS } from '../src/ftms.js';
import { PROPRIO } from '../src/proprio.js';
import { SIM } from '../src/sim.js';
import { ctx } from '../src/store.js';
import { LISTEN_MS, browserOf, checks, diagnose, readFeatures, report, verdict } from '../src/diag.js';

const u32 = (...w) => { const d = new DataView(new ArrayBuffer(w.length * 4)); w.forEach((x, i) => d.setUint32(i * 4, x, true)); return d; };
// Un tapis FTMS complet : données, commande, état, plages, fonctions (distance, pente, énergie, cœur ; consignes vitesse et pente).
function fullTreadmill() {
  const c = {0x2acd: new Chr(0x2acd), 0x2ad9: new Chr(0x2ad9), 0x2ada: new Chr(0x2ada), 0x2ad4: new Chr(0x2ad4), 0x2ad5: new Chr(0x2ad5), 0x2acc: new Chr(0x2acc)};
  c[0x2ad4].val = dv16(100, 1200, 10); c[0x2ad5].val = dv16(0, 150, 5); c[0x2acc].val = u32(1 << 2 | 1 << 3 | 1 << 9 | 1 << 10, 0b11);
  return c;
}
// Une trame : vitesse (drapeau 0 à zéro), distance (bit 2), pente (bit 3).
const frame = () => dv(0x0c, 0x00, 0x90, 0x01, 0x10, 0x00, 0x00, 0x14, 0x00, 0x00, 0x00);
const listen = (chars, n) => async () => { for (let k = 0; k < n; k++) chars[0x2acd].emit(frame()); };

test('tapis FTMS complet : compatible, chaque point vérifié, sans rien commander pendant le diagnostic', async () => {
  const e = await setup(); const chars = fullTreadmill(); withBt(e, device('KT-X', named(U.ftms, 0x1826, chars))); await connect();
  chars[0x2ad9].emit(dv(0x80, 0x00, 0x01)); const writes = chars[0x2ad9].writes.length;
  const c = await diagnose(listen(chars, 3));
  assert.equal(c.verdict, 'compatible'); assert.equal(c.frames, 3); assert.deepEqual(c.seen.sort(), ['distance', 'pente', 'vitesse']);
  assert.deepEqual(c.features, {mesures: ['distance', 'pente', 'énergie', 'cœur'], consignes: ['vitesse', 'pente']}); assert.deepEqual(c.ranges['vitesse'], [1, 12, 0.1]);
  assert.equal(chars[0x2ad9].writes.length, writes);   // aucune commande envoyée : ni démarrage, ni vitesse, ni pente
  const lines = checks(c); assert.ok(lines.some(([m, l]) => m === '✓' && /Tapis connecté : KT-X/.test(l)));
  assert.ok(lines.some(([m, l]) => m === '✗' && /Mesure : temps/.test(l))); assert.ok(lines.some(([m, l]) => m === '?' && /Mesure : cœur/.test(l)));
  const r = report(c, new Date(Date.UTC(2026, 11, 13))); assert.match(r, /Bilan : Compatible/); assert.match(r, /2026-12-13/); assert.match(r, /Plages : .*vitesse/);
  // Sans attente injectée : l'écoute dure LISTEN_MS au minuteur.
  const later = diagnose(); await flush(); tick(LISTEN_MS); assert.equal((await later).frames, 0);
  done();
});
test('tapis FTMS qui refuse le contrôle ou ne dit rien : partiellement compatible, ou diagnostic incomplet', async () => {
  const e = await setup(); const chars = fullTreadmill(); delete chars[0x2acc]; withBt(e, device('', named(U.ftms, 0x1826, chars))); await connect();
  chars[0x2ad9].emit(dv(0x80, 0x00, 0x05));
  const c = await diagnose(listen(chars, 2)); assert.equal(c.verdict, 'partiel'); assert.equal(c.features, undefined);
  assert.ok(checks(c).some(([m, l]) => m === '✗' && /Contrôle refusé/.test(l))); assert.ok(checks(c).some(([m, l]) => m === '?' && /Consigne de vitesse/.test(l)));
  assert.ok(checks(c).some(([, l]) => /sans nom/.test(l)));
  assert.match(report(c), /Fonctions : null/);
  const quiet = await diagnose(async () => {}); assert.equal(quiet.verdict, 'incomplet'); assert.ok(checks(quiet).some(([m, l]) => m === '?' && /Aucune donnée reçue/.test(l)));
  done();
});
test('sans Bluetooth, sans tapis, en simulateur ou au protocole propriétaire', async () => {
  let e = await setup({bluetooth: false}); Object.assign(ctx, {dev: null, btDevice: undefined, devInfo: undefined, svcIds: undefined}); let c = await diagnose(); assert.equal(c.verdict, 'incomplet'); assert.equal(checks(c)[0][0], '✗'); assert.equal(checks(c).length, 2);
  assert.match(checks({...c, ios: true})[2][1], /Bluefy/);
  e = await setup(); ctx.dev = SIM; c = await diagnose(); assert.equal(c.verdict, 'incomplet'); assert.match(report(c), /Appareil : –/);
  withBt(e, device('P', propSvc())); await connect(); c = await diagnose(); assert.equal(ctx.dev, PROPRIO); assert.equal(c.verdict, 'partiel'); assert.match(checks(c).at(-1)[1], /propriétaire/);
  PROPRIO.close(); done();
});
test('bilan : non compatible sans protocole connu ; fonctions illisibles ; vitesse non annoncée en consigne', async () => {
  const base = {bluetooth: true, connected: true, ftms: false, proprio: false, frames: undefined, seen: [], chars: {}, info: {}, services: []};
  assert.equal(verdict(base), 'non'); assert.match(checks(base).at(-1)[1], /Aucun protocole connu/);
  const noTarget = {...base, ftms: true, frames: 4, seen: ['vitesse'], chars: {'Point de commande': true}, control: 'ok', features: {mesures: [], consignes: ['pente']}};
  assert.equal(verdict(noTarget), 'partiel'); assert.ok(checks(noTarget).some(([m, l]) => m === '✗' && /Consigne de vitesse/.test(l)));
  assert.equal(await readFeatures({getCharacteristic: async () => { throw new Error('x'); }}), undefined);
  // Des données sans vitesse : la vitesse reste à vérifier, jamais déclarée absente.
  const noSpeed = checks({...base, ftms: true, frames: 3, seen: [], chars: {}}); assert.ok(noSpeed.some(([m, l]) => m === '?' && /Mesure : vitesse/.test(l))); done();
});
test('rapport anonyme : le jour, le navigateur et le système seuls', () => {
  assert.equal(browserOf('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.1 Mobile Safari/537.36'), 'Chrome 120 · Android');
  assert.equal(browserOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17.0 Mobile Safari'), 'Version 17 · iPhone');
  assert.equal(browserOf('inconnu'), '? · ?');
});
