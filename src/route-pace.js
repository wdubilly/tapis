// Parcours (tracé GPX, ville en 3D) : la position suit la distance réellement marchée, pas l'horloge.
// Marcher plus vite fait finir plus tôt ; le « temps restant » est recalculé avec la vitesse du moment.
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
/** Secondes restantes jusqu'au temps de programme `to`, depuis `t`, à la vitesse `sp` (km/h) ; sinon l'écart de programme. */
export function leftSec(p, t, to, sp) {
  return byDist(p) && live(sp) ? Math.max(0, kmAtTime(p, to) - kmAtTime(p, t)) / sp * 3600 : to - t;
}
export const remainSec = (p, t, sp) => leftSec(p, t, total(p), sp);
