// Salle Fitness (séances illustrées) : des repères sur chaque carte pour choisir d'un coup d'œil (difficulté, type, déjà faite),
// et des filtres en pastilles au-dessus de la liste. La difficulté et le type se lisent dans les étapes, sans rien demander.
import { chips } from './chips.js';
import { $ } from './dom.js';
import { t } from './i18n.js';
import { total } from './program.js';
import { ctx } from './store.js';

/** Effort moyen : la vitesse, majorée par la pente (une côte à 10 % compte comme marcher bien plus vite). */
const effort = p => p.steps.reduce((a, s) => a + s.s * (1 + s.i * 0.1) * s.d, 0) / Math.max(1, total(p));
/** 0 Facile, 1 Moyenne, 2 Soutenue. */
export const lvlOf = p => { const e = effort(p); return e < 5 ? 0 : e < 6.2 ? 1 : 2; };
/** Le type : montée progressive (la pente ne fait que monter), côtes (une vraie pente, 8 % ou plus), intervalles (l'allure monte et
 * redescend au moins 3 fois), côtes douces (4 % ou plus) ou plat. */
export function typeOf(p) {
  const st = p.steps, maxI = Math.max(...st.map(s => s.i)), mid = st.slice(1, -1);   // sans l'échauffement ni le retour au calme
  const turns = d => st.slice(1).filter((s, k) => d * (s.s - st[k].s) > 0.4).length;
  if (maxI >= 4 && mid.length >= 3 && mid.every((s, k) => !k || s.i >= mid[k - 1].i)) return 'prog';
  if (maxI >= 8) return 'cotes';
  if (turns(1) >= 3 && turns(-1) >= 3) return 'inter';
  return maxI >= 4 ? 'cotes' : 'plat';
}
const LVL = ['Facile', 'Moyenne', 'Soutenue'], TYPE = {plat: 'Plat', cotes: 'Côtes', inter: 'Intervalles', prog: 'Montée progressive'};
/** Nombre de fois qu'elle a été marchée (l'historique garde le nom de la séance). */
export const doneOf = p => ctx.hist.filter(r => r.name === p.name).length;
/** Les étiquettes d'une carte. */
export function tagsOf(p) {
  const n = doneOf(p), l = lvlOf(p);
  return '<div class="ftags"><span class="ftag l' + l + '">' + t(LVL[l]) + '</span><span class="ftag">' + t(TYPE[typeOf(p)]) + '</span>' +
    (n ? '<span class="ftag done">' + (n > 1 ? t('Faite ✓ ×{n}', {n}) : t('Faite ✓')) + '</span>' : '') + '</div>';
}
const FILTERS = {all: () => true, court: p => total(p) <= 1800, facile: p => !lvlOf(p), cotes: p => typeOf(p) !== 'plat' && typeOf(p) !== 'inter', neuf: p => !doneOf(p)};
export const FIT = {f: 'all'};
export const keep = p => FILTERS[FIT.f](p);
/** Les pastilles de filtre ; un appui redessine la liste (`redraw`). */
export function fitFilters(redraw) {
  chips('pfilt', [['all', t('Toutes')], ['court', t('30 min ou moins')], ['facile', t('Facile')], ['cotes', t('Côtes')], ['neuf', t('Pas encore faites')]], FIT.f);
  $('pfilt').onchange = e => { FIT.f = e.target.value; redraw(); };
}
