// Les villes à gagner (salle Gaming mood) : chaque ville gagnée est un passe, que l'utilisateur dépense sur la ville de son choix
// (set.cityPicks, la liste des villes choisies). Un passe au départ, un de plus par niveau gagné et par ville bouclée en entier. Seules
// comptent les séances faites sur un vrai tapis (pas le simulateur, r.sim). Une ville déjà marchée reste toujours ouverte.
// Au départ, 4 villes sont offertes, tirées au hasard une fois pour toutes (set.cityGift) : une de chaque terrain (plat, vallonné,
// montée) et une de plus ; le passe du départ en ouvre une cinquième, au choix.
// Pour essayer : l'adresse avec `?drw` ouvre toutes les villes, sans rien changer aux passes.
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { t } from './i18n.js';
import { terrainOf } from './cityterrain.js';
import { bonusXp } from './weekly.js';
import { ctx, saveSet, set } from './store.js';

const real = hist => hist.filter(r => !r.sim);
// les villes elles-mêmes : leurs autres boucles (courte…) s'ouvrent avec elles et ne comptent ni dans la liste ni pour gagner
const BASE = Object.values(catalog).filter(c => !c.variantOf);
/** Les villes, de la boucle la plus courte à la plus longue : l'ordre de la liste. */
export const ORDER = () => [...BASE].sort((a, b) => a.lengthKm - b.lengthKm).map(c => c.itinerary);
const KM = Object.fromEntries(BASE.map(c => [c.itinerary, c.lengthKm]));
/** Le niveau : une minute marchée sur un vrai tapis = 1 XP, et 60 de plus par défi de la semaine réussi (weekly.js) ; le niveau n demande 60 × n XP de plus que le précédent (1 h pour le 2). */
export function level(hist = ctx.hist) {
  let xp = Math.round(real(hist).reduce((s, r) => s + (r.dur || 0), 0) / 60) + bonusXp(hist), n = 1;
  while (xp >= 60 * n) { xp -= 60 * n; n++; }
  return {n, xp, need: 60 * n};
}
/** Les villes bouclées en entier (à 5 % près), sur un vrai tapis. */
export const looped = (hist = ctx.hist) => new Set(real(hist).filter(r => r.km >= (KM[r.city] ?? Infinity) * 0.95).map(r => r.city));
/** Les villes gagnées depuis le début : une au départ, une par niveau gagné et par ville bouclée. */
export const credits = (hist = ctx.hist) => level(hist).n + looped(hist).size;
const picks = () => set.cityPicks || [];
/** Les passes pas encore dépensés. */
export const passes = (hist = ctx.hist) => Math.max(0, credits(hist) - picks().length);
/** Les villes offertes au départ : tirées une fois (`rand`, au hasard), gardées ensuite. */
export const GIFT = 4;
export function gift(rand = Math.random) {
  if (!set.cityGift) {
    const draw = list => list.splice(Math.floor(rand() * list.length), 1)[0], left = BASE.map(c => c.itinerary), terr = id => {
      const c = BASE.find(x => x.itinerary === id); return terrainOf(c.lengthKm, c.hillM); };
    const g = ['plat', 'vallon', 'montee'].map(tr => left.filter(id => terr(id) === tr)).filter(l => l.length).map(l => { const id = draw(l); left.splice(left.indexOf(id), 1); return id; });
    while (g.length < GIFT && left.length) g.push(draw(left));
    set.cityGift = g; saveSet();
  }
  return set.cityGift;
}
/** `?drw` dans l'adresse : toutes les villes ouvertes, pour les essayer. */
export const allOpen = () => new URLSearchParams(location.search).has('drw');
/** Les villes ouvertes : celles choisies avec un passe, et toutes celles déjà marchées. */
export function unlocked(hist = ctx.hist) {
  const walked = new Set(hist.map(r => r.city).filter(Boolean));
  const g = gift();
  return new Set(ORDER().filter(id => allOpen() || walked.has(id) || picks().includes(id) || g.includes(id)));
}
/** Dépense un passe sur la ville `id` ; faux s'il n'en reste pas, ou si elle est déjà ouverte. */
export function pick(id) {
  if (!passes() || unlocked().has(id)) return false;
  set.cityPicks = [...picks(), id]; return true;
}
/** L'annonce après une séance qui a fait gagner `n` villes (rien si aucune). */
export const wonSay = n => !n ? '' : n > 1 ? t('{n} villes gagnées ! Choisis-les dans Gaming mood.', {n}) : t('Ville gagnée ! Choisis-la dans Gaming mood.');
