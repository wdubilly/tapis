// Pilote des tapis Pafers (et BH iBoxster) ; pas encore validé sur un vrai tapis (exp). D'après la description du protocole
// dans QZ ; aucun code repris. Trames 55, commande, longueur, données, sans contrôle. Vitesse et pente en entiers (pas de 1).
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live } from './live.js';

export const PAFERS = '72d70001-501f-46f7-95f9-23846ee1aba3';
const TX = '72d70002-501f-46f7-95f9-23846ee1aba3', RX = '72d70003-501f-46f7-95f9-23846ee1aba3';
const ff = n => Array(n).fill(0xff);
export const OPEN = [[0x55, 0xbb, 0x01, 0xff], [0x55, 0x0c, 0x01, 0xff], [0x55, 0x1f, 0x01, 0xff], [0x55, 0x0a, 0x01, 0x02],
  [0x55, 0x01, 0x06, 0x39, 0x01, 0x32, 0x19, 0xa5, 0x32], [0x55, 0x15, 0x01, 0x00], [0x55, 0x0f, 0x02, 0x01, 0x00], [0x55, 0x11, 0x01, 0x00], [0x55, 0x08, 0x01, 0x01]];
export const POLL = [0x55, 0x0d, 0x0a, ...ff(10)], START = [0x55, 0x0a, 0x01, 0x01], STOP = [0x55, 0x0a, 0x01, 0x02];
export const speedFrame = k => [0x55, 0x0f, 0x02, Math.round(Math.min(22, Math.max(0, k))), 0x00];
export const inclineFrame = p => [0x55, 0x11, 0x01, Math.round(Math.min(15, Math.max(0, p)))];
export const POLL_MS = 500, GAP_MS = 120;
const wait = ms => new Promise(r => setTimeout(r, ms));

export const PAFERS_DRV = {
  name: 'Pafers', exp: true, pending: 0, q: Promise.resolve(),
  async init(server) {
    const svc = await server.getPrimaryService(PAFERS);
    this.tx = await svc.getCharacteristic(TX); this.rx = await svc.getCharacteristic(RX);
    this.q = Promise.resolve(); this.pending = 0; clearInterval(this.timer);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    for (const f of OPEN) this.send(f);
    this.timer = setInterval(() => { if (!this.pending) this.send(POLL, true); }, POLL_MS);
    await this.q;
  },
  send(b, quiet) {
    this.pending++; const p = new Uint8Array(b);
    this.q = this.q.then(async () => { (quiet ? dlog : log)('→', hex(p));
      await (this.tx.properties.write ? this.tx.writeValueWithResponse(p) : this.tx.writeValueWithoutResponse(p)); await wait(GAP_MS); })
      .catch(e => log('Erreur écriture :', e.message)).finally(() => { this.pending = Math.max(0, this.pending - 1); });
    return this.q;
  },
  // état de 13 octets : vitesse en unités + centièmes (le tapis dit 1 km/h à l'arrêt), pente entière
  parse(v) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (b.length !== 13) { log('←', hex(v)); return; }
    dlog('←', hex(v)); const s = b[9] + b[10] / 100; live.speed = s === 1 ? 0 : s; live.incline = b[11];
  },
  start() { return this.send(START); },
  stop() { return this.send(STOP); },
  pause() { return this.send(STOP); },
  setSpeed(k) { return this.send(speedFrame(k)); },
  setIncline(p) { return this.send(inclineFrame(p)); },
  close() { clearInterval(this.timer); },
};
