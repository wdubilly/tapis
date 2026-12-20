// L'onglet Marcher en quatre salles, quatre moods : chacun choisit le sien. Chaque salle a sa
// couleur, sa vraie capture d'écran (img/salles.webp, une image pour les quatre), son ton et son défi ; en tête, le niveau (une minute marchée = 1 XP) et la série de jours.
// « Pour toi » : la salle la plus marchée ces derniers temps, une idée seulement, toutes restent ouvertes. Les quatre boutons gardent
// leur identifiant (pvil, pmap, pill, tplan) et leur action.
import { BONUS, challenge } from './weekly.js';
import { $ } from './dom.js';
import { nf } from './format.js';
import { weekStart } from './history.js';
import { t } from './i18n.js';
import { planNext } from './plan.js';
import { libHooks } from './libhooks.js';
import { ctx } from './store.js';
import { VILLES } from './villes.js';
import { level, unlocked } from './unlock.js';
export { level };

export const SALLES = [
  {id: 'ville', btn: 'pvil', tag: 'Salle 1 · Gaming mood', title: 'Ville en 3D', line: 'Porto, Doha, New York… Ton tapis devient la manette : chaque pas fait avancer la ville.'},
  {id: 'nature', btn: 'pmap', tag: 'Salle 2 · Natural mood', title: 'Randonnées', line: 'De vrais sentiers sur la carte : la pente du tapis suit chaque montée et chaque descente.'},
  {id: 'fitness', btn: 'pill', tag: 'Salle 3 · Fitness mood', title: 'Séances illustrées', line: 'Forêt, col, côte : des séances rythmées, en images. On accélère, on grimpe, on transpire.'},
  {id: 'training', btn: 'tplan', tag: 'Salle 4 · Training mood', title: 'Plan sur plusieurs jours', line: 'Un objectif, un programme : chaque jour sa séance, cochée quand elle est faite.'},
];
const CITY_NAMES = () => new Set(VILLES().map(v => v[1]));
/** La salle d'une séance enregistrée ; les plus anciennes (sans `salle`) d'après leur plan ou leur nom de ville, sinon Fitness. */
export const salleOf = r => r.salle || (r.plan ? 'training' : r.theme === 'ville' && CITY_NAMES().has(r.name) ? 'ville' : 'fitness');
/** La salle des dernières séances (vingt au plus) la plus fréquentée, null sans séance. */
export function forYou(hist = ctx.hist) {
  const n = {}; for (const r of hist.slice(0, 20)) n[salleOf(r)] = (n[salleOf(r)] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] ?? null;
}
const day = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Les jours d'affilée avec au moins une séance, jusqu'à aujourd'hui (ou hier, si la séance du jour reste à faire). */
export function streak(hist = ctx.hist, now = Date.now()) {
  const days = new Set(hist.map(r => day(r.at))), d = new Date(day(now));
  if (!days.has(d.getTime())) d.setDate(d.getDate() - 1);
  let n = 0; while (days.has(d.getTime())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/** Le défi d'une salle et où l'on en est. */
export function quest(id, hist = ctx.hist, now = Date.now()) {
  const mine = hist.filter(r => salleOf(r) === id);
  if (id === 'ville') return [t('Villes gagnées'), unlocked(hist).size + ' / ' + VILLES().length];
  if (id === 'nature') { const m = new Date(now); m.setDate(1); m.setHours(0, 0, 0, 0); return [t('Dénivelé ce mois-ci'), nf(mine.filter(r => r.at >= m.getTime()).reduce((s, r) => s + (r.climb || 0), 0)) + ' m']; }
  if (id === 'fitness') return [t('Défi : 3 séances cette semaine'), Math.min(3, mine.filter(r => r.at >= weekStart(now)).length) + ' / 3'];
  const p = ctx.plan && planNext();
  return p ? [t('Semaine {w} du plan', {w: p.w + 1}), p.ss.filter((_, k) => ctx.plan.done.includes(p.w + '-' + k)).length + ' / ' + p.ss.length] : [t('Pas encore de plan : choisis-en un'), ''];
}
const IC = {flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 3 1 3-3z"/>', star: '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/>',
  medal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>'};
const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>';
// le défi de la semaine, sous le niveau : son intitulé, où l'on en est, ce qu'il rapporte
const weekCard = () => { const c = challenge(ctx.hist);
  return '<div class="gweek' + (c.done ? ' ok' : '') + '">' + icon('medal') + '<span><small>' + t('Défi de la semaine') + '</small>' + c.label + '</span><strong>' +
    (c.done ? t('Réussi · +{x} XP', {x: BONUS}) : c.have + ' / ' + c.goal + ' · +' + BONUS + ' XP') + '</strong></div>'; };
export function renderSalles() {
  const lv = level(), s = streak(), pick = forYou();
  $('pgame').innerHTML = '<div class="glvl"><b>' + t('Niveau {n}', {n: lv.n}) + '</b><span>' + t('{x} XP avant le niveau {n}', {x: lv.need - lv.xp, n: lv.n + 1}) + '</span>' +
    '<i><em style="width:' + Math.round(lv.xp / lv.need * 100) + '%"></em></i></div>' + weekCard() + (s ? '<span class="gstreak">' + icon('flame') + t('{n} j d\'affilée', {n: s}) + '</span>' : '');
  for (const x of SALLES) {
    const [q, v] = quest(x.id), meta = x.id === 'ville' ? t('{n} villes', {n: VILLES().length}) + ' · ' + t('Expérimental') : '';
    const b = $(x.btn); b.className = 'salle s-' + x.id + (x.id === pick ? ' pick' : '');
    b.innerHTML = '<span class="sdeco"><span class="stag">' + t(x.tag) + '</span>' + (x.id === pick ? '<span class="sfor">' + icon('star') + t('Pour toi') + '</span>' : '') + '</span>' +
      '<span class="sbody"><b>' + t(x.title) + '</b>' + (meta ? '<small>' + meta + '</small>' : '') + '<span>' + t(x.line) + '</span>' +
      '<span class="squest">' + icon('medal') + '<span>' + q + '</span><strong>' + v + '</strong></span><span class="sgo">' + t('Entrer') + icon('go') + '</span></span>';
  }
}
// liste « Mes parcours » ouverte, l'accueil est caché : ses salles se vident (page plus légère, EcoIndex), et reviennent à la fermeture
libHooks.push(open => { if (!open) { renderSalles(); return; } $('pgame').innerHTML = ''; for (const x of SALLES) $(x.btn).innerHTML = ''; });
