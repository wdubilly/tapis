// Pilote des tapis Domyos (Decathlon), service série Microchip ; pas encore validé sur un vrai tapis (exp). Écrit d'après la
// description du protocole dans QZ (qdomyos-zwift) ; aucun code repris. Trames : f0, commande, données, puis un octet de
// contrôle = somme des octets précédents modulo 256. L'état arrive en deux paquets (20 + 6 octets) qu'il faut recoller.
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live, setHrT } from './live.js';

export const UART = '49535343-fe7d-4ae5-8fa9-9fafd205e455';
const TX = '49535343-8841-43f4-a8d4-ecbe34729bb3', RX = '49535343-1e4d-4bd9-ba61-23c647249616';
export const sum = b => b.reduce((a, x) => a + x, 0) % 256;
const ck = (...b) => [...b, sum(b)];
const ff = n => Array(n).fill(0xff);
/** Après connexion : mise à zéro de la vitesse et de la pente, puis la suite d'ouverture du tapis. */
export const OPEN = [ck(0xf0, 0xc8, 0x01), ck(0xf0, 0xc9), ck(0xf0, 0xa3), ck(0xf0, 0xa4), ck(0xf0, 0xa5), ck(0xf0, 0xab), ck(0xf0, 0xc4, 0x03)];
/** Démarrage de la bande (envoyé seulement sur « Démarrer ») : trames de 27 et 23 octets, chacune en deux paquets. */
export const START = [[0xf0, 0xcb, 0x02, 0x00, 0x08, ...ff(13), 0x01, 0x00], [0x00, 0x01, ...ff(4), 0xb6],
  [0xf0, 0xad, 0xff, 0xff, 0x00, 0x05, ...ff(7), 0x00, 0x00, ...ff(3), 0x01, 0xff], [0xff, 0xff, 0x94],
  [0xf0, 0xcb, ...ff(12), 0x01, 0x00, 0x14, 0x01, 0xff, 0xff], [...ff(6), 0xbd]];
export const POLL = ck(0xf0, 0xac), STOP = ck(0xf0, 0xc8, 0x00);
/** Vitesse et pente ensemble (km/h et % × 10, sur 2 octets), 23 octets envoyés en deux paquets (20 + 3). */
export function target(kmh, pct) {
  const s = Math.round(Math.min(22, Math.max(0, kmh)) * 10), i = Math.round(Math.min(20, Math.max(0, pct)) * 2) * 5;
  return ck(0xf0, 0xad, 0xff, 0xff, s >> 8, s & 255, ...ff(7), i >> 8, i & 255, ...ff(7));
}
export const POLL_MS = 400, GAP_MS = 120;
const wait = ms => new Promise(r => setTimeout(r, ms));

export const DOMYOS = {
  name: 'Domyos (Decathlon)', exp: true, pending: 0, q: Promise.resolve(), target: {s: 0, i: 0},
  async init(server) {
    const svc = await server.getPrimaryService(UART);
    this.tx = await svc.getCharacteristic(TX); this.rx = await svc.getCharacteristic(RX);
    this.q = Promise.resolve(); this.pending = 0; this.part = null; clearInterval(this.timer);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    for (const f of OPEN) this.send(f);
    this.timer = setInterval(() => { if (!this.part && !this.pending) this.send(POLL, true); }, POLL_MS);   // jamais d'attente qui s'allonge
    await this.q;
  },
  // une écriture à la fois, un court repos ensuite ; une trame longue part en paquets de 20 octets
  send(b, quiet) {
    this.pending++;
    this.q = this.q.then(async () => { for (let k = 0; k < b.length; k += 20) { const p = new Uint8Array(b.slice(k, k + 20)); (quiet ? dlog : log)('→', hex(p));
      await (this.tx.properties.write ? this.tx.writeValueWithResponse(p) : this.tx.writeValueWithoutResponse(p)); await wait(GAP_MS); } })
      .catch(e => log('Erreur écriture :', e.message)).finally(() => { this.pending = Math.max(0, this.pending - 1); });   // une file d'avant une reconnexion ne le fait pas passer sous zéro
    return this.q;
  },
  parse(v) {
    const b = [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)];
    // premier paquet d'un état (f0 bc / f0 db, 20 octets) : gardé jusqu'à la suite
    if (b.length === 20 && b[0] === 0xf0 && (b[1] === 0xbc || b[1] === 0xdb)) { this.part = b; return; }
    const all = this.part ? [...this.part, ...b] : b; this.part = null;
    if (all.length !== 26) { log('←', hex(v)); return; }
    dlog('←', hex(new Uint8Array(all)));
    const raw = all[2] << 8 | all[3];
    live.speed = all[7] / 10; live.incline = Math.max(0, ((raw > 10000 ? raw - 65512 : raw - 1000) / 10)); setHrT(all[18]);
  },
  // démarrer : la vitesse et la pente voulues, puis la suite de démarrage du tapis, puis de nouveau la consigne
  async start() { this.send(target(this.target.s, this.target.i)); for (const f of START) this.send(f); return this.send(target(this.target.s, this.target.i)); },
  stop() { return this.send(STOP); },
  pause() { return this.send(STOP); },
  setSpeed(k) { this.target.s = k; return this.send(target(k, this.target.i)); },
  setIncline(p) { this.target.i = p; return this.send(target(this.target.s, p)); },
  close() { clearInterval(this.timer); },
};
