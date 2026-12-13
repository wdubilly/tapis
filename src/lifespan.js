// Pilote des tapis LifeSpan (service 0xFFF0 comme FitShow, mais autre protocole : trames de 5 octets, sans contrôle) ; pas
// encore validé sur un vrai tapis (exp). D'après la description du protocole dans QZ ; aucun code repris. Une réponse se
// rapporte à la dernière question posée : la vitesse est demandée en continu. Pas de pente.
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live } from './live.js';

export const OPEN = [[0x02, 0, 0, 0, 0], [0xc2, 0, 0, 0, 0], [0xe9, 0xff, 0, 0, 0], [0xe4, 0x00, 0xf4, 0, 0]];
export const ASK_SPEED = [0xa1, 0x82, 0, 0, 0], START = [0xe1, 0, 0, 0, 0], STOP = [0xe0, 0, 0, 0, 0];
/** Consigne : unités et centièmes de km/h. */
export const speedFrame = k => { const c = Math.round(Math.min(22, Math.max(0, k)) * 100); return [0xd0, Math.floor(c / 100), c % 100, 0, 0]; };
export const POLL_MS = 500, GAP_MS = 120;
const wait = ms => new Promise(r => setTimeout(r, ms));

export const LIFESPAN = {
  name: 'LifeSpan', exp: true, pending: 0, q: Promise.resolve(), last: null,
  async init(server) {
    const svc = await server.getPrimaryService(0xfff0);
    this.tx = await svc.getCharacteristic(0xfff2); this.rx = await svc.getCharacteristic(0xfff1);
    this.q = Promise.resolve(); this.pending = 0; this.last = null; clearInterval(this.timer);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    for (const f of OPEN) this.send(f);
    this.timer = setInterval(() => { if (!this.pending) this.send(ASK_SPEED, true); }, POLL_MS);
    await this.q;
  },
  send(b, quiet) {
    this.pending++; const p = new Uint8Array(b);
    this.q = this.q.then(async () => { (quiet ? dlog : log)('→', hex(p)); this.last = b[0] << 8 | b[1];
      await (this.tx.properties.write ? this.tx.writeValueWithResponse(p) : this.tx.writeValueWithoutResponse(p)); await wait(GAP_MS); })
      .catch(e => log('Erreur écriture :', e.message)).finally(() => { this.pending = Math.max(0, this.pending - 1); });
    return this.q;
  },
  parse(v) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (this.last === 0xa182 && b.length >= 4) { dlog('←', hex(v)); live.speed = b[2] + b[3] / 100; live.incline = 0; }
    else log('←', hex(v));
  },
  start() { return this.send(START); },
  stop() { return this.send(STOP); },
  pause() { return this.send(STOP); },
  setSpeed(k) { return this.send(speedFrame(k)); },
  setIncline() { return Promise.resolve(); },   // pas de pente
  close() { clearInterval(this.timer); },
};
