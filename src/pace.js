// Vitesse de départ préférée (Réglages › Profil) : chaque parcours est recalé pour partir à cette vitesse. Toutes les étapes sont
// décalées d'autant : elles gardent leurs écarts (plus vite, plus lentement), dans les limites du tapis ; une étape à l'arrêt le reste.
import { set } from './store.js';

const r1 = v => Math.round(v * 10) / 10;
/** Le parcours `p` recalé sur la vitesse de départ `start` (km/h) ; tel quel si aucune n'est choisie. Le parcours enregistré n'est pas modifié. */
export function paced(p, start = set.vdep) {
  if (!p || !(start > 0) || !p.steps.length) return p;
  const off = start - p.steps[0].s;
  return {...p, steps: p.steps.map(s => ({...s, s: s.s > 0 ? r1(Math.min(set.smax, Math.max(set.smin, s.s + off))) : s.s}))};
}
