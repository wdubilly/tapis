// Pilote des tapis Sole et apparentés (F80, F85, F63, TT8, « SOLE BT », « SPIRIT BT »…), service série Microchip comme
// Domyos mais autre protocole ; pas encore validé sur un vrai tapis (exp). D'après la description du protocole dans QZ ;
// aucun code repris. Trames 5b, longueur, données, 5d, sans contrôle. Vitesse et pente ne se règlent que par crans
// (plus / moins) : le pilote compare l'état lu à la consigne et envoie un cran à la fois, jamais sans état récent.
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live, setHrT } from './live.js';
import { UART } from './domyos.js';

const TX = '49535343-8841-43f4-a8d4-ecbe34729bb3', RX = '49535343-1e4d-4bd9-ba61-23c647249616';
export const fr = (...p) => [0x5b, p.length, ...p, 0x5d];
const OK = c => fr(0x00, c, 0x4f, 0x4b);   // accusé « OK » d'un code
export const OPEN = [fr(0xf0), ...Array(4).fill(fr(0x03, 0x01)), OK(0x09)];
export const POLL = OK(0x10);
export const START = [...Array(3).fill(fr(0x03, 0x04)), OK(0x40)];
export const STOP = [...Array(3).fill(fr(0x03, 0x06)), OK(0x32), ...Array(3).fill(fr(0x03, 0x07))];
/** Crans : vitesse + / −, pente + / − (1 % par cran). */
export const STEP = {sUp: fr(0xf1, 0x02), sDn: fr(0xf1, 0x03), iUp: fr(0xf1, 0x04), iDn: fr(0xf1, 0x05)};
export const POLL_MS = 300, GAP_MS = 120, STALE_MS = 2000;
const wait = ms => new Promise(r => setTimeout(r, ms));

export const SOLE = {
  name: 'Sole', exp: true, q: Promise.resolve(), target: {s: null, i: null}, seenAt: 0, stepAt: 0, pending: 0,
  async init(server) {
    const svc = await server.getPrimaryService(UART);
    this.tx = await svc.getCharacteristic(TX); this.rx = await svc.getCharacteristic(RX);
    this.q = Promise.resolve(); this.target = {s: null, i: null}; this.seenAt = this.stepAt = this.pending = 0; clearInterval(this.timer);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    for (const f of OPEN) this.send(f);
    // une interrogation (et au plus un cran) seulement quand plus rien n'attend : la file ne s'allonge jamais
    this.timer = setInterval(() => { if (!this.pending) { this.step(); this.send(POLL, true); } }, POLL_MS);
    await this.q;
  },
  send(b, quiet) {
    const p = new Uint8Array(b); this.pending++;
    this.q = this.q.then(async () => { (quiet ? dlog : log)('→', hex(p));
      await (this.tx.properties.write ? this.tx.writeValueWithResponse(p) : this.tx.writeValueWithoutResponse(p)); await wait(GAP_MS); })
      .catch(e => log('Erreur écriture :', e.message)).finally(() => { this.pending = Math.max(0, this.pending - 1); });   // une file d'avant une reconnexion ne le fait pas passer sous zéro
    return this.q;
  },
  parse(v) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (b.length !== 18) { log('←', hex(v)); return; }
    dlog('←', hex(v)); live.speed = b[10] / 10; live.incline = b[11]; setHrT(b[9]); this.seenAt = Date.now();
  },
  // un cran vers la consigne, seulement sur un état récent et reçu depuis le cran précédent (jamais de crans à l'aveugle)
  step() {
    if (Date.now() - this.seenAt > STALE_MS || this.seenAt <= this.stepAt) return;
    const {s, i} = this.target, go = f => { this.stepAt = Date.now(); this.send(f); };
    if (s != null && Math.abs(live.speed - s) >= 0.1) go(live.speed < s ? STEP.sUp : STEP.sDn);
    else if (i != null && Math.abs(live.incline - i) >= 1) go(live.incline < i ? STEP.iUp : STEP.iDn);
  },
  start() { for (const f of START) this.send(f); return this.q; },
  stop() { this.target = {s: null, i: null}; for (const f of STOP) this.send(f); return this.q; },
  pause() { return this.stop(); },
  setSpeed(k) { this.target.s = Math.min(22, Math.max(0, k)); return Promise.resolve(); },
  setIncline(p) { this.target.i = Math.min(15, Math.max(0, Math.round(p))); return Promise.resolve(); },
  close() { clearInterval(this.timer); },
};
