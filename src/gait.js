// Marche, course, ou les deux (profil, set.gait) : les séances, parcours et villes sont écrits pour la marche ; à la course, leurs vitesses
// deviennent celles d'un footing (× 1,9 : 4,2 → 8 km/h, 5 → 9,5 km/h) ; « se mettre à la course », c'est la marche-course : les moments
// soutenus se courent doucement (× 1,6 : 5 → 8 km/h), les autres se marchent. Chaque étape garde sa vitesse de marche (s0) : revenir à la marche la retrouve. Un parcours écrit à
// des vitesses de course (au-delà de 6,5 km/h) n'est jamais touché. Toujours dans les limites du tapis (clampS, vitesse maximale).
import { clampS } from './program.js';
import { ctx, saveProgs, set } from './store.js';

export const GAITS = ['walk', 'run', 'mix'];
export const RUN = 1.9, MIX = 1.6, WALK_MAX = 6.5;
export const gait = () => GAITS.includes(set.gait) ? set.gait : 'walk';
/** La vitesse d'une étape écrite pour la marche (`s` km/h), selon l'allure ; `hard` : un moment soutenu du parcours. */
export const pace = (s, hard, g = gait()) => Math.round(clampS(g === 'run' ? s * RUN : g === 'mix' && hard ? s * MIX : s) * 10) / 10;
/** Les étapes d'un parcours de marche, à l'allure du profil (sur place) ; un parcours de course reste tel quel. */
export function paced(steps, g = gait()) {
  if (!steps.every(s => (s.s0 ?? s.s) <= WALK_MAX)) return steps;
  const v = steps.map(s => s.s0 ?? s.s).sort((a, b) => a - b), mid = v[Math.floor(v.length / 2)];
  for (const s of steps) { s.s0 ??= s.s; s.s = pace(s.s0, s.s0 > mid, g); }
  return steps;
}
/** Tous les parcours à l'allure du profil : au démarrage et quand l'allure change. */
export function paceAll() { for (const p of ctx.progs) paced(p.steps); saveProgs(); }
