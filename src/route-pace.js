// Parcours (tracé GPX, ville en 3D) : la position suit la distance réellement marchée, pas l'horloge.
// Marcher plus vite fait finir plus tôt ; le « temps restant » suit l'écart entre la vitesse du moment et celle prévue.
// Le « temps de programme » est le temps qu'il aurait fallu en marchant exactement au rythme prévu : étapes, coach et carte s'y repèrent.
import { total } from './program.js';

const kmOf = s => s.s * s.d / 3600;
export const byDist = p => !!(p && (p.route || p.city));
/** Distance prévue (km) pour arriver au temps de programme `t`. */
export function kmAtTime(p, t) {
  let a = 0, d = 0;
  for (const s of p.steps) { if (t < a + s.d) return d + kmOf(s) * Math.max(0, t - a) / s.d; a += s.d; d += kmOf(s); }
  return d;
}
/** Temps de programme (s) atteint après avoir marché `d` km. */
export function timeAtKm(p, d) {
  let t = 0;
  for (const s of p.steps) { const k = kmOf(s); if (d < k) return t + d / s.s * 3600; d -= k; t += s.d; }
  return t;
}
const live = sp => sp > .3;
/**
 * Secondes restantes jusqu'au temps de programme `to`, depuis `t`, sur un parcours : chaque étape à sa vitesse prévue, décalée de
 * l'écart entre la vitesse du moment `sp` et celle prévue pour l'étape en cours (marcher 1 km/h plus vite fait finir plus tôt ;
 * l'échauffement, plus lent, n'allonge pas toute la suite) ; les étapes à l'arrêt ne comptent pas. Sinon l'écart de programme.
 */
export function leftSec(p, t, to, sp) {
  if (!byDist(p) || !live(sp)) return to - t;
  let a = 0, now = null, sec = 0;
  for (const s of p.steps) { if (now === null && t < a + s.d) now = s; a += s.d; }
  const dev = now ? sp - now.s : 0;
  a = 0;
  for (const s of p.steps) {
    const part = Math.min(to, a + s.d) - Math.max(t, a);
    if (part > 0 && s.s > 0) sec += s.s * part / Math.max(.5, s.s + dev);
    a += s.d;
  }
  return sec;
}
export const remainSec = (p, t, sp) => leftSec(p, t, total(p), sp);
