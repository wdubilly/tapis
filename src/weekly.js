// Le défi de la semaine (accueil Marcher, salles.js) : un défi différent chaque lundi, le même pour tout le monde, tiré d'une liste ;
// réussi sur un vrai tapis (pas le simulateur), il rapporte 60 XP de plus, de quoi gagner un niveau, donc une ville, au début (unlock.js).
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { terrainOf } from './cityterrain.js';
import { weekStart } from './history.js';
import { t } from './i18n.js';

/** Les XP d'un défi réussi. */
export const BONUS = 60;
const TERR = Object.fromEntries(Object.values(catalog).map(c => [c.itinerary, terrainOf(c.lengthKm, c.hillM)]));
const sumOf = (l, k) => l.reduce((s, r) => s + (r[k] || 0), 0);
// [clé, intitulé, but, où l'on en est d'après les séances de la semaine]
export const CHALLENGES = [
  ['km', 'Marche {g} km cette semaine', 10, l => Math.floor(sumOf(l, 'km'))],
  ['villes', 'Marche dans {g} villes différentes', 2, l => new Set(l.filter(r => r.city).map(r => r.city.replace(/-courte$/, ''))).size],
  ['dp', 'Grimpe {g} m de dénivelé', 150, l => Math.round(sumOf(l, 'climb'))],
  ['relief', '{g} séances en ville vallonnée ou en montée', 2, l => l.filter(r => TERR[r.city] === 'vallon' || TERR[r.city] === 'montee').length],
  ['seances', '{g} séances de 20 minutes ou plus', 4, l => l.filter(r => r.dur >= 1200).length],
  ['nature', '{g} randonnée en Natural mood', 1, l => l.filter(r => r.salle === 'nature').length],
];
const WEEK = 7 * 864e5;
/** Le défi de la semaine qui contient `now` : le même pour tous, il change chaque lundi. */
export const challengeOf = now => CHALLENGES[Math.floor((weekStart(now) + 4 * 864e5) / WEEK) % CHALLENGES.length];
/** Où l'on en est du défi de cette semaine-là : {key, label, have, goal, done}. */
export function challenge(hist, now = Date.now()) {
  const [key, label, goal, count] = challengeOf(now), wk = weekStart(now);
  const have = Math.min(goal, count(hist.filter(r => !r.sim && r.at >= wk && r.at < wk + WEEK + 36e5)));   // + 1 h : semaine d'un changement d'heure
  return {key, label: t(label, {g: goal}), have, goal, done: have >= goal};
}
/** Les XP de tous les défis réussis : une fois par semaine où il l'a été. */
export function bonusXp(hist) {
  const weeks = new Set(hist.filter(r => !r.sim).map(r => weekStart(r.at)));
  return [...weeks].filter(w => challenge(hist, w + 36e5).done).length * BONUS;
}
