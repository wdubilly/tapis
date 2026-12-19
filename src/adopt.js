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
const seen = {s: null, sAt: 0, sMoved: 0, i: null, iAt: 0, iMoved: 0};
/** Mémorise la mesure et dit depuis combien de temps elle ne bouge plus ; `Moved` : quand elle a changé de valeur pour la dernière fois. */
const steady = (key, v, now) => {
  if (seen[key] !== v) { if (seen[key] !== null) seen[key + 'Moved'] = now; seen[key] = v; seen[key + 'At'] = now; }
  return now - seen[key + 'At'];
};

/** La pente pour les calories et le dénivelé : celle lue sur le tapis si elle a déjà bougé, sinon la consigne de l'appli (une pente
 *  figée ne compte pas la montée) ; un tapis sans pente motorisée reste à sa mesure, à défaut à plat. */
export const inclineOf = () => ctx.dev?.noIncline ? live.incline ?? 0 : live.incline != null && seen.iMoved > 0 ? live.incline : run.i;
export function adoptTreadmill(now = Date.now()) {
  if (!ctx.dev || !run.on || run.paused) return;
  const ds = live.speed == null ? 0 : steady('s', live.speed, now), di = live.incline == null ? 0 : steady('i', live.incline, now);
  // vitesse et pente attendent chacune leur propre consigne : en ville, la pente de la rue change souvent, sans bloquer la reprise de la vitesse
  if (now - (run.cmdAt || 0) >= SETTLE_MS && ds >= STEADY_MS && live.speed > MIN_DS && Math.abs(live.speed - run.s) >= MIN_DS) {
    const to = clampS(live.speed); log('Vitesse réglée sur le tapis, reprise :', live.speed);
    run.su = Math.round((run.su + to - run.s) * 100) / 100; run.s = to;   // gardée comme la vitesse ajoutée à la main
  }
  // la pente n'est reprise que si la mesure a bougé depuis la dernière consigne : certains tapis annoncent une pente figée (0 %)
  // qui ne suit pas leur moteur, et la reprendre ramenait le tapis à plat sans qu'on puisse plus rien y faire
  if (now - (run.cmdIAt || 0) >= SETTLE_MS && di >= STEADY_MS && seen.iMoved > (run.cmdIAt || 0) && Math.abs(live.incline - run.i) >= MIN_DI) {
    const to = clampI(live.incline); log('Pente réglée sur le tapis, reprise :', live.incline);
    run.tu = Math.round((run.tu + to - run.i) * 100) / 100; run.i = to;   // gardée comme la pente ajoutée à la main : la rue et l'étape s'y ajoutent
  }
}
