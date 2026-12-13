// Protocole FitShow (services 0xFFF0, 0xFFE0 ou 0xAE00) : EXPÉRIMENTAL (trames 02 … xor 03, d'après l'appli open source QZ).
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live, setHrT } from './live.js';

export const PROPRIO = {
  name: 'Propriétaire 0xFFF0 (expérimental)', q: Promise.resolve(), target: {s:1, i:0},
  async init(server) {
    // FitShow : le même protocole sur 0xFFF0, 0xFFE0 ou 0xAE00 selon les modèles
    let svc; for (const u of [0xfff0, 0xffe0, 0xae00]) { svc = await server.getPrimaryService(u).catch(() => null); if (svc) break; }
    if (!svc) throw new Error('service FitShow introuvable');
    const chars = await svc.getCharacteristics();
    this.tx = chars.find(c => c.properties.write || c.properties.writeWithoutResponse);
    this.rx = chars.find(c => c.properties.notify);
    if (!this.tx || !this.rx) throw new Error('caractéristiques du protocole propriétaire introuvables');
    this.q = Promise.resolve(); clearInterval(this.timer);
    log('Propriétaire : écriture', this.tx.uuid, '· notifications', this.rx.uuid);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    this.timer = setInterval(() => this.send([0x51], true), 700);
    await this.send([0x50, 0x00]);
  },
  send(p, quiet) {
    const x = p.reduce((a, b) => a ^ b, 0), fr = new Uint8Array([0x02, ...p, x, 0x03]);
    this.q = this.q.then(() => { (quiet ? dlog : log)('→', hex(fr));
      return this.tx.properties.write ? this.tx.writeValueWithResponse(fr) : this.tx.writeValueWithoutResponse(fr); })
      .catch(e => log('Erreur écriture :', e.message));
    return this.q;
  },
  parse(v) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (b[1] === 0x51) dlog('←', hex(v));
    // position du pouls dans la trame d'état : supposée (octet 13), vérifiée par la plage plausible
    if (b[1] === 0x51) { if (b[2] === 3 && b.length > 5) { live.speed = b[3] / 10; live.incline = b[4] << 24 >> 24; if (b.length > 14) setHrT(b[13]); } else live.speed = 0; }
    else log('←', hex(v));
  },
  start() { return this.send([0x53, 0x01]); },
  stop() { return this.send([0x53, 0x03]); },
  pause() { return this.send([0x53, 0x03]); },
  setSpeed(k) { this.target.s = k; return this.send([0x53, 0x02, Math.round(k * 10), Math.round(this.target.i)]); },
  setIncline(p) { this.target.i = p; return this.send([0x53, 0x02, Math.round(this.target.s * 10), Math.round(p)]); },
  close() { clearInterval(this.timer); },
};
