// Salle Natural (randonnées sur carte) : des repères sur chaque carte, comme dans Fitness (terrain, difficulté, faite et meilleur
// temps), et des filtres en pastilles. Le terrain se lit comme pour les villes (dénivelé par kilomètre, cityterrain.js) ; la
// difficulté compte 100 m de montée comme un kilomètre de plus (une marche de 5 km plate est facile, 10 km et plus soutenue).
import { chips } from './chips.js';
import { terrainOf } from './cityterrain.js';
import { $ } from './dom.js';
import { hm } from './format.js';
import { t } from './i18n.js';
import { ctx } from './store.js';

/** 0 Facile, 1 Moyenne, 2 Soutenue. */
export const hikeLvl = (km, m) => { const s = km + m / 100; return s < 5 ? 0 : s < 10 ? 1 : 2; };
const LVL = ['Facile', 'Moyenne', 'Soutenue'], TER = {plat: 'Plat', vallon: 'Vallonné', montee: 'Montagne'};
/** Marchée combien de fois, et en combien de temps au mieux (l'historique garde le nom de la randonnée). */
// une étape de traversée (partie du milieu ou arrêtée en route) ne compte pas pour le meilleur temps, mais la randonnée reste « faite »
export const bestOf = name => { const d = ctx.hist.filter(r => r.name === name && !r.part).map(r => r.dur || 0); return d.length ? Math.min(...d) : null; };
/** Les étiquettes d'une randonnée. */
export function hikeTags(name, km, m) {
  const l = hikeLvl(km, m), b = bestOf(name);
  return '<div class="ftags"><span class="ftag">' + t(TER[terrainOf(km, m)]) + '</span><span class="ftag l' + l + '">' + t(LVL[l]) + '</span>' +
    (b != null ? '<span class="ftag done">' + t('Faite ✓ · {t}', {t: hm(b)}) + '</span>' : '') + '</div>';
}
const FILTERS = {all: () => true, court: km => km <= 5, plat: (km, m) => terrainOf(km, m) === 'plat', vallon: (km, m) => terrainOf(km, m) !== 'plat', neuf: (km, m, n) => bestOf(n) == null};
export const HIKE = {f: 'all'};
export const hikeKeep = (name, km, m) => FILTERS[HIKE.f](km, m, name);
/** Les pastilles de filtre ; un appui redessine la liste (`redraw`). */
export function hikeFilters(redraw) {
  chips('phfilt', [['all', t('Toutes')], ['court', t('5 km ou moins')], ['plat', t('Plates')], ['vallon', t('Vallonnées')], ['neuf', t('Pas encore faites')]], HIKE.f);
  $('phfilt').onchange = e => { HIKE.f = e.target.value; redraw(); };
}
