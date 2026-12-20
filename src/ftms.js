// FTMS : standard Bluetooth "Fitness Machine Service".
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live, setHrT } from './live.js';

export const FTMS = {
  name: 'FTMS (standard)', q: Promise.resolve(), seen: new Set(), control: '', frames: 0, ranges: {},
  async init(server) {
    this.q = Promise.resolve();
    const svc = this.svc = await server.getPrimaryService(0x1826);   // gardé pour le diagnostic (lecture seule)
    this.seen = new Set(); this.control = '';
    this.cp = await svc.getCharacteristic(0x2ad9);
    await this.cp.startNotifications();
    this.cp.addEventListener('characteristicvaluechanged', e => {
      const v = e.target.value; const r = ['', 'OK', 'non supporté', 'paramètre invalide', 'échec', 'contrôle refusé'][v.getUint8(2)] || v.getUint8(2);
      log('← réponse op 0x' + v.getUint8(1).toString(16) + ' :', r);
      // « Prendre la main » (op 0x00) refusée : un autre appareil ou une autre appli pilote déjà le tapis.
      if (v.getUint8(1) === 0x00) this.control = v.getUint8(2) === 1 ? 'ok' : 'refusé';
      if (v.getUint8(1) === 0x00 && v.getUint8(2) === 5) this.onRefused?.();
    });
    try { const d = await svc.getCharacteristic(0x2acd); await d.startNotifications();
      d.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value)); } catch (e) { log('Pas de données tapis :', e.message); }
    try { const s = await svc.getCharacteristic(0x2ada); await s.startNotifications();
      s.addEventListener('characteristicvaluechanged', e => log('← statut', hex(e.target.value))); } catch {}
    this.ranges = {}; this.frames = 0;   // plages annoncées et données reçues : lues par le diagnostic
    for (const [u, nm, k, f] of [[0x2ad4, 'vitesse', 100, 'getUint16'], [0x2ad5, 'inclinaison', 10, 'getInt16']]) try {
      const v = await (await svc.getCharacteristic(u)).readValue();
      this.ranges[nm] = [v[f](0, true) / k, v[f](2, true) / k, v.getUint16(4, true) / k];
      log('Plage ' + nm + ' :', ...this.ranges[nm].slice(0, 2).flatMap((x, i) => i ? ['→', x] : [x]), 'pas', this.ranges[nm][2]);
    } catch {}
    // Pas de pente motorisée : le tapis ne la déclare pas parmi ses consignes (0x2ACC), ou sa plage de pente est nulle.
    this.noIncline = false;
    try { this.noIncline = !((await (await svc.getCharacteristic(0x2acc)).readValue()).getUint32(4, true) >> 1 & 1); } catch {}
    if (this.ranges.inclinaison && this.ranges.inclinaison[1] <= 0) this.noIncline = true;
    if (this.noIncline) log('Pas de pente motorisée : aucune consigne de pente envoyée');
    await this.cmd([0x00]);
  },
  cmd(bytes) {
    this.q = this.q.then(async () => { log('→', hex(new Uint8Array(bytes))); await this.cp.writeValueWithResponse(new Uint8Array(bytes)); })
      .catch(e => log('Erreur écriture :', e.message));
    return this.q;
  },
  parse(v) {
    dlog('← données', hex(v)); this.frames++;
    const f = v.getUint16(0, true); let o = 2;
    // les mesures que le tapis envoie (drapeaux FTMS), retenues pour le diagnostic
    for (const [bit, name] of [[4, 'distance'], [8, 'pente'], [16, 'dénivelé'], [128, 'énergie'], [256, 'cœur'], [1024, 'temps']]) if (f & bit) this.seen.add(name);
    if (!(f & 1)) this.seen.add('vitesse');
    if (!(f & 1)) { live.speed = v.getUint16(o, true) / 100; o += 2; }
    if (f & 2) o += 2;
    if (f & 4) { live.dist = (v.getUint16(o, true) | v.getUint8(o + 2) << 16) / 1000; o += 3; }
    if (f & 8) { live.incline = v.getInt16(o, true) / 10; o += 4; }
    if (f & 16) o += 4;          // dénivelé positif / négatif
    if (f & 32) o += 1;          // allure instantanée
    if (f & 64) o += 1;          // allure moyenne
    if (f & 128) { const e = v.getUint16(o, true); live.kcal = e === 0xffff ? null : e; o += 5; }   // énergie dépensée (kcal), 0xFFFF : inconnue
    if (f & 256) { if (o < v.byteLength) setHrT(v.getUint8(o)); o += 1; }
    if (f & 512) o += 1;         // équivalent métabolique
    if (f & 1024 && o + 1 < v.byteLength) live.time = v.getUint16(o, true);   // temps écoulé selon le tapis (s)
  },
  start() { return this.cmd([0x00]).then(() => this.cmd([0x07])); },
  stop() { return this.cmd([0x08, 0x01]); },
  pause() { return this.cmd([0x08, 0x02]); },
  setSpeed(k) { const v = Math.round(k * 100); return this.cmd([0x02, v & 255, v >> 8]); },
  setIncline(p) { if (this.noIncline) return Promise.resolve(); const v = Math.round(p * 10) & 0xffff; return this.cmd([0x03, v & 255, v >> 8]); },
};
