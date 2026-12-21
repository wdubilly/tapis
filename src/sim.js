// Simulateur : pour tester l'appli sans tapis.
import { log } from './log.js';
import { live, setHrT } from './live.js';

export const SIM = {
  name: 'Simulateur', tgt: {s:0, i:0}, run: false,
  async init() { live.speed = 0; live.incline = 0; live.dist = null;
    this.iv = setInterval(() => {
      const ts = this.run ? this.tgt.s : 0;
      live.speed = +(live.speed + Math.sign(ts - live.speed) * Math.min(.2, Math.abs(ts - live.speed))).toFixed(2);
      live.incline = +(live.incline + Math.sign(this.tgt.i - live.incline) * Math.min(.5, Math.abs(this.tgt.i - live.incline))).toFixed(1);
      if (this.run) setHrT(Math.round(68 + live.speed * 9 + live.incline * 2.6));   // pouls simulé
    }, 250); },
  // start rend une promesse, comme un vrai tapis (adopt.js enchaîne dessus quand une consigne a été ignorée)
  async start() { this.run = true; log('SIM démarrage'); }, stop() { this.run = false; this.tgt.i = 0; log('SIM arrêt'); }, pause() { this.run = false; log('SIM pause'); },
  setSpeed(k) { this.tgt.s = k; log('SIM vitesse', k); }, setIncline(p) { this.tgt.i = p; log('SIM pente', p); },
  close() { clearInterval(this.iv); },
};
