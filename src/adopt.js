// Réglages faits sur le tapis lui-même (ses boutons, sa télécommande) : l'appli les reprend au lieu de les écraser.
// Sans cela, la consigne suivante (pente de la rue, étape, zone cardio) renvoyait la vitesse et la pente de l'appli et annulait le geste.
import { clampI, clampS } from './program.js';
import { live } from './live.js';
import { log } from './log.js';
import { run } from './runstate.js';
import { ctx } from './store.js';

/** Une mesure stable depuis ce temps (ms) n'est plus une montée en vitesse du tapis : quelqu'un l'a réglé. */
export const STEADY_MS = 3000;
/** Après une consigne de l'appli, le tapis met ce temps (ms) à la rejoindre : rien n'est repris pendant ce délai. */
export const SETTLE_MS = 6000;
/** Écart minimal repris : vitesse (km/h) et pente (points). */
export const MIN_DS = .3, MIN_DI = .5;
const seen = {s: null, sAt: 0, i: null, iAt: 0};
/** Mémorise la mesure et dit depuis combien de temps elle ne bouge plus. */
const steady = (key, v, now) => { if (seen[key] !== v) { seen[key] = v; seen[key + 'At'] = now; } return now - seen[key + 'At']; };

export function adoptTreadmill(now = Date.now()) {
  if (!ctx.dev || !run.on || run.paused) return;
  const ds = live.speed == null ? 0 : steady('s', live.speed, now), di = live.incline == null ? 0 : steady('i', live.incline, now);
  if (now - (run.cmdAt || 0) < SETTLE_MS) return;
  if (ds >= STEADY_MS && live.speed > MIN_DS && Math.abs(live.speed - run.s) >= MIN_DS) {
    const to = clampS(live.speed); log('Vitesse réglée sur le tapis, reprise :', live.speed);
    run.su = Math.round((run.su + to - run.s) * 100) / 100; run.s = to;   // gardée comme la vitesse ajoutée à la main
  }
  if (di >= STEADY_MS && Math.abs(live.incline - run.i) >= MIN_DI) {
    const to = clampI(live.incline); log('Pente réglée sur le tapis, reprise :', live.incline);
    run.tu = Math.round((run.tu + to - run.i) * 100) / 100; run.i = to;   // gardée comme la pente ajoutée à la main : la rue et l'étape s'y ajoutent
  }
}
