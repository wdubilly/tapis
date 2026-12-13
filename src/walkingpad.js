// Pilote des Kingsmith WalkingPad à service 0xFE00 (A1, C2, R1…), pas encore validé sur un vrai tapis (exp : rappel du
// bouton d'arrêt à la connexion, vérifié par le test de compatibilité au premier contact). Écrit d'après la description du protocole de la bibliothèque
// libre ph4-walkingpad (licence MIT) ; aucun code repris.
// Trame : F7 A2 commande valeur contrôle FD, contrôle = (A2 + commande + valeur) modulo 256. Réponses d'état : F8 A2 …
// Pas de pente sur ces tapis. Le WalkingPad R2 (services 0x1234 / 0xFED7) parle un autre protocole : non géré ici.
import { log, dlog } from './log.js';
import { hex } from './format.js';
import { live } from './live.js';

const FE = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';
export const WP_SVC = FE('fe00');
/** Commandes du protocole : interroger l'état, régler la vitesse (km/h × 10), changer de mode, démarrer la bande. */
export const WP = {ask: 0, speed: 1, mode: 2, belt: 4, manual: 1, standby: 2};
/** Écart minimal entre deux commandes, et délai entre le passage en mode manuel et le démarrage de la bande. */
export const GAP_MS = 700, SETTLE_MS = 1500;
const wait = ms => new Promise(r => setTimeout(r, ms));
export const frame = (cmd, val) => new Uint8Array([0xf7, 0xa2, cmd, val, (0xa2 + cmd + val) % 256, 0xfd]);

export const WALKINGPAD = {
  name: 'WalkingPad', exp: true, pending: 0, q: Promise.resolve(),
  async init(server) {
    const svc = await server.getPrimaryService(WP_SVC);
    this.rx = await svc.getCharacteristic(FE('fe01')); this.tx = await svc.getCharacteristic(FE('fe02'));
    this.q = Promise.resolve(); this.pending = 0; clearInterval(this.timer);
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    // l'état n'arrive que sur demande : interrogé en continu (la file espace les commandes de 700 ms)
    this.timer = setInterval(() => { if (!this.pending) this.send(WP.ask, 0, true); }, GAP_MS * 2);
    await this.send(WP.ask, 0);
  },
  // une commande à la fois, 700 ms au moins après la précédente
  send(cmd, val, quiet) {
    this.pending++;
    const fr = frame(cmd, val);
    this.q = this.q.then(async () => { (quiet ? dlog : log)('→', hex(fr));
      await (this.tx.properties.write ? this.tx.writeValueWithResponse(fr) : this.tx.writeValueWithoutResponse(fr)); await wait(GAP_MS); })
      .catch(e => log('Erreur écriture :', e.message)).finally(() => { this.pending = Math.max(0, this.pending - 1); });   // une file d'avant une reconnexion ne le fait pas passer sous zéro
    return this.q;
  },
  parse(v) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (b[0] === 0xf8 && b[1] === 0xa2 && b.length > 4) { dlog('←', hex(v)); live.speed = b[3] / 10; live.incline = 0; }
    else log('←', hex(v));
  },
  // démarrer : mode manuel, puis la bande (le tapis demande ce délai) ; seulement sur « Démarrer » dans l'appli
  async start() { await this.send(WP.mode, WP.manual); await wait(SETTLE_MS); return this.send(WP.belt, 1); },
  // arrêter : vitesse nulle, puis veille
  async stop() { await this.send(WP.speed, 0); await wait(SETTLE_MS); return this.send(WP.mode, WP.standby); },
  pause() { return this.send(WP.speed, 0); },
  setSpeed(k) { return this.send(WP.speed, Math.max(0, Math.min(255, Math.round(k * 10)))); },
  setIncline() { return Promise.resolve(); },   // pas de pente
  close() { clearInterval(this.timer); },
};
