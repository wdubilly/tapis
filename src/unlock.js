// Les villes à gagner (salle Gaming mood) : une seule ouverte au départ, la boucle la plus courte. Chaque niveau gagné, et chaque ville
// bouclée en entier, en ouvre une de plus, de la plus courte à la plus longue : les villes ajoutées plus tard prennent leur place d'elles-
// mêmes. Seules comptent les séances faites sur un vrai tapis (pas le simulateur, r.sim). Une ville déjà marchée reste toujours ouverte.
// Le passe : une seule fois, l'utilisateur ouvre lui-même la ville de son choix (set.cityPass) ; les autres restent à gagner.
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { ctx, set } from './store.js';

const real = hist => hist.filter(r => !r.sim);
/** Les villes, de la boucle la plus courte à la plus longue : l'ordre où on les gagne. */
export const ORDER = () => Object.values(catalog).sort((a, b) => a.lengthKm - b.lengthKm).map(c => c.itinerary);
const KM = Object.fromEntries(Object.values(catalog).map(c => [c.itinerary, c.lengthKm]));
/** Le niveau : une minute marchée sur un vrai tapis = 1 XP ; le niveau n demande 60 × n XP de plus que le précédent (1 h pour le 2). */
export function level(hist = ctx.hist) {
  let xp = Math.round(real(hist).reduce((s, r) => s + (r.dur || 0), 0) / 60), n = 1;
  while (xp >= 60 * n) { xp -= 60 * n; n++; }
  return {n, xp, need: 60 * n};
}
/** Les villes bouclées en entier (à 5 % près), sur un vrai tapis. */
export const looped = (hist = ctx.hist) => new Set(real(hist).filter(r => r.km >= (KM[r.city] ?? Infinity) * 0.95).map(r => r.city));
/** Les villes ouvertes : une au départ, une de plus par niveau gagné et par ville bouclée, celle du passe et toutes celles déjà marchées. */
export function unlocked(hist = ctx.hist) {
  const n = level(hist).n + looped(hist).size, walked = new Set(hist.map(r => r.city).filter(Boolean));
  return new Set(ORDER().filter((id, i) => i < n || walked.has(id) || id === set.cityPass));
}
