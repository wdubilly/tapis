// Réglages faits sur le tapis lui-même (ses boutons, sa télécommande) : l'appli les reprend au lieu de les écraser.
// Sans cela, la consigne suivante (pente de la rue, étape, zone cardio) renvoyait la vitesse et la pente de l'appli et annulait le geste.
import { clampI, clampS } from './program.js';
import { live } from './live.js';
import { log } from './log.js';
import { run } from './runstate.js';
import { ctx } from './store.js';
import { applyTarget, iStep } from './control.js';

/** Une mesure stable depuis ce temps (ms) n'est plus une montée en vitesse du tapis : quelqu'un l'a réglé. */
export const STEADY_MS = 3000;
/** Après une consigne de l'appli, le tapis met ce temps (ms) à la rejoindre : rien n'est repris pendant ce délai. */
export const SETTLE_MS = 6000;
/** Écart minimal repris : vitesse (km/h) et pente (points). */
export const MIN_DS = .3, MIN_DI = .5;
/** En dessous (km/h), ce n'est pas un choix : la vitesse de reprise d'un tapis relancé à la main. */
export const ADOPT_MIN = 1.5;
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
  if (live.speed != null && Math.abs(live.speed - run.s) < MIN_DS) run.retried = false;   // consigne suivie
  // vitesse et pente attendent chacune leur propre consigne : en ville, la pente de la rue change souvent, sans bloquer la reprise de la vitesse
  if (now - (run.cmdAt || 0) >= SETTLE_MS && ds >= STEADY_MS && live.speed >= ADOPT_MIN && Math.abs(live.speed - run.s) >= MIN_DS) {
    // la mesure n'a pas bougé depuis la consigne : le tapis l'a ignorée (après un arrêt à la main, il attend un nouveau départ) ; on la
    // renvoie une fois, après ce départ (il roule déjà) ; s'il l'ignore encore, l'appli suit le tapis, pour que la voix dise vrai
    if (seen.sMoved < (run.cmdAt || 0) && !run.retried) { run.retried = true; run.cmdAt = now; log('Consigne ignorée par le tapis, renvoyée :', run.s);
      ctx.dev.start().then(() => applyTarget(run.s, run.i)); return; }
    run.retried = false; const to = clampS(live.speed); log('Vitesse réglée sur le tapis, reprise :', live.speed);
    run.su = Math.round((run.su + to - run.s) * 100) / 100; run.s = to;   // gardée comme la vitesse ajoutée à la main
  }
  // la pente n'est reprise que si la mesure a bougé depuis la dernière consigne : certains tapis annoncent une pente figée (0 %)
  // qui ne suit pas leur moteur, et la reprendre ramenait le tapis à plat sans qu'on puisse plus rien y faire
  if (now - (run.cmdIAt || 0) >= SETTLE_MS && di >= STEADY_MS && seen.iMoved > (run.cmdIAt || 0) && Math.abs(live.incline - run.i) >= Math.max(MIN_DI, iStep())) {   // moins d'un pas : l'arrondi du tapis
    const to = clampI(live.incline); log('Pente réglée sur le tapis, reprise :', live.incline);
    run.tu = Math.round((run.tu + to - run.i) * 100) / 100; run.i = to;   // gardée comme la pente ajoutée à la main : la rue et l'étape s'y ajoutent
  }
}
