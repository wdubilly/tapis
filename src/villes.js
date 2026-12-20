// Promenades en ville 3D (moteur repris de drwil_walk, dossier ville/) : les villes proposées sous « Mes parcours », et le parcours
// créé au choix : plat, la ville défile de la distance marchée sur le tapis (la boucle recommence tant que la séance dure).
import catalog from '../ville/data/villes.json' with { type: 'json' };
import shapes from '../ville/data/vignettes.json' with { type: 'json' };
import shots from '../ville/data/captures.json' with { type: 'json' };
import { mkStep } from './courses.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { hm, n1, nf } from './format.js';
import { stepLen } from './energy.js';
import { GIFT, ORDER, level, passes, pick, unlocked } from './unlock.js';
import { TERRAINS, terrainOf } from './cityterrain.js';
import { aboutOf } from './cityabout.js';
import { ask } from './dialog.js';
import { paced } from './gait.js';
import { L, t } from './i18n.js';
import { ctx, saveProgs, saveSet, set } from './store.js';
import { dU, dst } from './units.js';

// itinéraire, nom dans la langue de l'appli, longueur de la boucle (km), dénivelé positif (m, avec le relief) : lus du catalogue,
// où `npm run city` ajoute une ville et `npm run relief` met le dénivelé à jour
// le terrain se lit sur les montées soutenues (hillM) : les ponts de Venise font du D+, pas une ville vallonnée
// avec, pour une autre boucle de la même ville (courte…), l'itinéraire de sa ville et son genre ; VILLES : les villes seules, une carte chacune
const ROWS = () => Object.values(catalog).map(c => [c.itinerary, L.lang === 'en' ? c.labelEn : c.label, c.lengthKm, c.climbM, terrainOf(c.lengthKm, c.hillM),
  c.variantOf && catalog[c.variantOf].itinerary, c.variant]);
export const VILLES = () => ROWS().filter(v => !v[5]);
const row = id => ROWS().find(v => v[0] === id);
/** Les autres boucles de la ville `id`. */
export const variantsOf = id => ROWS().filter(v => v[5] === id);
export const VARIANTS = {courte: 'Boucle courte'};
// la vignette d'une ville : sa mini capture en 3D, sa case dans la planche img/villes.webp (une seule image pour toutes, dans l'ordre de
// ville/data/captures.json, `node tools/captures-villes.mjs`), avec la forme de sa boucle en petit dans un coin (ville/data/vignettes.json,
// `npm run vignettes`), sur une teinte propre à la ville. Une ville sans capture encore : la boucle seule ; sans boucle non plus : la teinte.
const HUES = [262, 150, 28, 210, 340, 190, 45, 120];
export function thumb(id, d = shapes[id], at = shots.indexOf(id)) {
  const hue = HUES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
  return '<span class="vthumb' + (at >= 0 ? ' shot" style="background-position:0 ' + (-65 * at) + 'px;' : '" style="') + 'background-color:hsl(' + hue + ' 45% 20%)">' +
    (d ? '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="' + d + '" stroke="hsl(' + hue + ' 85% 72%)"/></svg>' : '') + '</span>';
}
const climb = m => m === undefined ? '' : ' · ' + t('D+ {m} m', {m}).replace(/ /g, '\u00a0');   // « D+ 23 m » d'un bloc, jamais coupé
/** La carte d'une ville ; sans relief encore calculé (`npm run relief` à relancer), pas de dénivelé. */
// une ligne basse : la vignette, le nom et la boucle, puis la durée et « Choisir » (plus de villes à l'écran, moins à faire défiler)
export const card = ([id, n, km, m, tr]) => '<div class="card pitem vrow">' + thumb(id) + '<div class="vinfo"><div class="cap"><b>' + n + '</b><span>' +
  t('Boucle de {d} · {t}', {d: n1(dst(km)) + ' ' + dU(), t: hm(loopSec(km, tr))}) + climb(m) + '</span><i class="vter t-' + tr + '">' + t(TERRAINS[tr]) + '</i>' + about(id) + '</div>' +
  '<button class="pri" data-city="' + id + '">' + t('Choisir') + '</button><small class="mute" id="cgi-' + id + '">' + goalHint(cityGoal(id), km, tr) + '</small>' + others(id, tr) + '</div></div>';
// ses autres boucles, sous « Choisir » : une touche chacune, avec sa longueur, et son terrain s'il n'est pas celui de la ville
const others = (id, at) => variantsOf(id).map(([w, , km, , tr, , kind]) => '<button class="vchip" data-city="' + w + '">' + t(VARIANTS[kind]) + ' · ' + n1(dst(km)) + '\u00a0' + dU() +
  (tr === at ? '' : ' · ' + t(TERRAINS[tr])) + '</button>').join('');
// la durée d'une boucle, toujours annoncée : celle du parcours déjà choisi s'il fait une boucle (réglages compris), sinon celle qu'il
// aura (au rythme prévu, 4,5 km/h en moyenne)
const loopSec = (km, tr) => (6 + 5 * cyclesFor(km, tr)) * 60;
// dessinées seulement quand la liste des villes est ouverte : fermée, la page garde ses quelque 230 éléments de moins (EcoIndex)
// les villes se gagnent (unlock.js) : les ouvertes, de la plus courte à la plus longue, puis celles à gagner sous cadenas, avec « Ouvrir »
// tant qu'il reste une ville gagnée à choisir
// les villes à gagner, par paquets : les suivantes s'écrivent quand on arrive au bas de la liste (ou d'un geste sur « Voir … »), pour
// une page plus légère à l'ouverture (EcoIndex) ; la liste est finie, on voit combien il en reste
export const BATCH = 6;
const later = {rest: [], n: 0};
const more = (rest, n) => { Object.assign(later, {rest: rest.slice(BATCH), n});
  return rest.slice(0, BATCH).map(v => shutRow(v, n)).join('') + (later.rest.length ? '<button class="vmore" id="vmore">' + t('Voir les {k} autres villes', {k: later.rest.length}) + '</button>' : ''); };
/** Le paquet suivant des villes à gagner, à la place de « Voir … ». */
export function moreVilles() { if (!later.rest.length) return; const b = $('vmore'); const h = more(later.rest, later.n); b.insertAdjacentHTML('afterend', h); b.remove(); watchMore(); }
const watchMore = () => { if (!later.rest.length || !globalThis.IntersectionObserver) return; const b = $('vmore');
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); moreVilles(); } }, {rootMargin: '400px'}); io.observe(b); };
export const renderVilles = () => {
  const show = !$('plib').hidden && $('plib').dataset.mode === 'ville', won = unlocked(), all = ORDER().map(id => VILLES().find(v => v[0] === id)), n = passes();
  const open = all.filter(v => won.has(v[0])), shut = all.filter(v => !won.has(v[0]));
  $('pvils').innerHTML = show ? '<div class="vgoal"><label for="cgoal">' + t('Durée de la promenade') + '</label><select id="cgoal">' + goalOpts() + '</select></div>' +
    open.map(card).join('') + (shut.length ? '<h3 class="vwin">' + t('À gagner ({n})', {n: shut.length}) + '</h3>' + passNote(n, !picks().length) + more(shut, n) : '') : '';
  if (!show) return;
  watchMore();
  $('cgoal').onchange = e => { set.cityGoal = e.target.value; saveSet(); for (const [id, , km, , tr] of open) $('cgi-' + id).textContent = goalHint(set.cityGoal, km, tr); };
};
/** Sous « À gagner » : la première ville à choisir, les villes gagnées à choisir, ou comment gagner la prochaine. */
const picks = () => set.cityPicks || [];
export function passNote(n, first) {
  const lv = level();
  return '<p class="vpass">' + (first && n ? t('{g} villes offertes pour commencer, et une de plus en cadeau : touche « Ouvrir » sur celle que tu veux. Les suivantes se gagnent en marchant.', {g: GIFT}) :
    n > 1 ? t('Tu as {n} villes à choisir : ouvre celles que tu veux.', {n}) : n ? t('Tu as une ville à choisir : ouvre celle que tu veux.') :
    t('Prochaine ville à gagner : passe au niveau {n} (encore {x} XP) ou boucle une ville en entier, sur ton tapis.', {n: lv.n + 1, x: lv.need - lv.xp})) + '</p>';
}
// une ville fermée : en couleur, avec son terrain et son dénivelé pour aider à choisir, un petit cadenas (css), et « Ouvrir » s'il reste
// une ville gagnée à choisir
const shutRow = ([id, nm, km, m, tr], n) => '<div class="card pitem vrow vlock">' + thumb(id) + '<div class="vinfo"><div class="cap"><b>' + nm + '</b><span>' +
  t('Boucle de {d} · {t}', {d: n1(dst(km)) + ' ' + dU(), t: hm(loopSec(km, tr))}) + climb(m) + '</span><i class="vter t-' + tr + '">' + t(TERRAINS[tr]) + '</i>' + about(id) + '</div>' +
  (n ? '<button data-pass="' + id + '" aria-label="' + t('Ouvrir {v}', {v: nm}) + '">' + t('Ouvrir') + '</button>' : '') + '</div></div>';
/** Une ville gagnée dépensée sur la ville `id` : elle s'ouvre tout de suite (après confirmation). */
export async function usePass(id) {
  const v = VILLES().find(x => x[0] === id);
  if (!v || !passes() || !await ask(t('Ouvrir {v} ? Ce choix est définitif.', {v: v[1]}), t('Ouvrir'))) return;
  if (pick(id)) { saveSet(); renderVilles(); }
}
/** La durée qu'aura la ville `id` si on la choisit : celle choisie en tête de liste, sinon la sienne. */
const cityGoal = id => set.cityGoal ?? curGoal(id);
// la durée choisie sur la carte : '' une boucle (par défaut), 'm20' 20 minutes…, 'p8000' 8 000 pas (👣 : la séance finit au compte)
export const GOALS = ['', 'm20', 'm30', 'm45', 'm60', 'm90', 'p5000', 'p8000', 'p10000'];
const curGoal = id => ctx.progs.find(x => x.city === id)?.goal || '';
export const goalName = g => !g ? t('Une boucle') : g[0] === 'm' ? hm(+g.slice(1) * 60) : '👣 ' + t('{n} pas', {n: nf(+g.slice(1))});
const goalOpts = () => GOALS.map(g => '<option value="' + g + '"' + (g === (set.cityGoal ?? '') ? ' selected' : '') + '>' + goalName(g) + '</option>').join('');
/** Sous le choix : la part de la boucle qu'on marchera, ou le nombre de tours. */
export function goalHint(g, km, tr) {
  if (!g) return '';
  const r = kmWalked(goalSteps(g, tr)) / km;
  return r < 1 ? t('Un morceau de la boucle : environ {d}', {d: n1(dst(km * r)) + ' ' + dU()}) : t('Environ {n} tours de la boucle', {n: n1(r)});
}
// à la vitesse moyenne d'un cycle (4,5 km/h en marchant), le nombre de pas d'une minute (selon la taille, energy.js)
const perMin = tr => { const v = cycleKm(tr) * 12; return v / 3.6 / stepLen(v) * 60; };
/** Les minutes d'une séance de `n` pas (10 % de marge, la séance finit au compte), arrondies à 5. */
export const minsFor = (n, tr) => Math.max(20, Math.round(n / perMin(tr) * 1.1 / 5) * 5);
/** Les étapes d'une durée choisie : échauffement, cycles, un reste tranquille s'il en faut, retour au calme. */
export function stepsForMin(m, tr) {
  const n = Math.floor((m - 6) / 5), r = m - 6 - 5 * n, all = stepsFor(n, tr);
  if (r) all.splice(-1, 0, mkStep([r, 4.2, 0, '']));
  return paced(all);
}
const goalSteps = (g, tr) => stepsForMin(g[0] === 'm' ? +g.slice(1) : minsFor(+g.slice(1), tr), tr);
// échauffement de 3 min, puis des cycles de 5 min (3 min tranquilles à 4,2 km/h, 2 min plus soutenues à 5 km/h : 4,5 km/h en moyenne),
// retour au calme de 3 min, à plat (`flat` : le tapis ne suit pas la pente de la rue). Assez de cycles pour faire toute la boucle,
// au moins 5 (31 min) : une petite boucle se refait.
export const MIN_CYCLES = 5;
// à l'allure du profil (gait.js) : plus de distance par cycle en courant, donc moins de cycles pour la même boucle
const kmOfSteps = st => paced(st).reduce((a, s) => a + s.s * s.d / 3600, 0);
const cycleKm = tr => kmOfSteps(stepsFor(1, tr)) - kmOfSteps(stepsFor(0, tr));
export const cyclesFor = (km, tr) => Math.max(MIN_CYCLES, Math.ceil(Math.round((km - kmOfSteps(stepsFor(0, tr))) / cycleKm(tr) * 100) / 100));
export { TERRAINS, terrainOf } from './cityterrain.js';
// le mot sur la ville, replié sous « Le parcours » pour garder les cartes basses
// (son texte n'est écrit qu'au dépliage, aboutOpen : une liste plus légère, EcoIndex)
const about = id => aboutOf(id) && '<details class="vabout" data-about="' + id + '"><summary>' + t('Le parcours') + '</summary></details>';
/** « Le parcours » déplié : son texte écrit, une fois. */
export const aboutOpen = d => { if (d.open && d.dataset.about && !d.querySelector('p')) d.insertAdjacentHTML('beforeend', '<p>' + aboutOf(d.dataset.about) + '</p>'); };   // le terrain d'une ville (plat, vallonné, montée)
const terrById = id => row(id)[4];
// un cycle de 5 min par terrain : en plat, un vrai fractionné (2 min vives) ; vallonné, 3 min tranquilles et 2 plus soutenues ; en
// montée, 5 min régulières
const CYCLES = {
  plat: k => [mkStep([3, 4, 0, k ? 'Récupère, allure tranquille.' : '']), mkStep([2, 5.4, 0, 'Fractionné : on accélère !'])],
  vallon: k => [mkStep([3, 4.2, 0, k ? 'On ralentit un peu, respire.' : '']), mkStep([2, 5, 0, 'On accélère un peu.'])],
  montee: k => [mkStep([5, 4.4, 0, k ? '' : 'Allure régulière : laisse la pente travailler.'])],
};
const rythme = (n, tr = 'vallon') => Array.from({length: n}, (_, k) => CYCLES[tr](k)).flat();
const stepsFor = (n, tr) => paced([mkStep([3, 3.5, 0, 'Échauffement, on démarre en douceur.']), ...rythme(n, tr), {...mkStep([3, 3.5, 0, 'Retour au calme.']), flat:true}]);
const kmOf = id => row(id)?.[2];
const shape = steps => steps.map(s => [s.d, s.s, s.i].join()).join(';');
const kmWalked = steps => steps.reduce((a, s) => a + s.s * s.d / 3600, 0);
/** Un parcours de ville trop court pour faire sa boucle (la carte la montre en entier) : resté tel qu'il a été créé (31 min, avant la
 *  2.1.45), il reçoit la durée de sa boucle ; modifié, il garde ses étapes et des cycles s'ajoutent avant la dernière. Vrai s'il a changé. */
export function refit(p) {
  const km = p.city ? kmOf(p.city) : undefined;
  if (km === undefined || p.goal || kmWalked(p.steps) >= km) return false;   // une durée choisie reste celle-là
  const tr = terrById(p.city);
  if (shape(p.steps) === shape(stepsFor(MIN_CYCLES, tr))) { p.steps = stepsFor(cyclesFor(km, tr), tr); return true; }
  const last = p.steps.pop();
  while (kmWalked(paced([...p.steps, last])) < km) p.steps.push(...rythme(1, tr));
  p.steps.push(last); paced(p.steps); return true;
}
// une ville déjà choisie garde son parcours (réglages compris), sauf si on change sa durée ; sinon celui-ci
export function villeProg(id, g = curGoal(id)) {
  let p = ctx.progs.find(x => x.city === id);
  if (p && (p.goal || '') === g) return p;
  const v = row(id);
  if (!p) { p = {id:'v' + Date.now(), theme:'ville', name:v[1] + (v[6] ? ' · ' + t(VARIANTS[v[6]]) : ''), city:id}; ctx.progs.unshift(p); }
  setGoal(p, g); saveProgs(); fillSelect(); return p;
}
/** Une durée pour le parcours de ville `p` : ses étapes, et le compte de pas qui l'arrête s'il y en a un. */
export function setGoal(p, g) {
  const tr = terrById(p.city); p.steps = g ? goalSteps(g, tr) : stepsFor(cyclesFor(kmOf(p.city), tr), tr);
  if (g) p.goal = g; else delete p.goal;
  if (g[0] === 'p') p.stopSteps = +g.slice(1); else delete p.stopSteps;
}
/** La distance prévue d'un parcours (km), au rythme de ses étapes. */
export const plannedKm = p => kmWalked(p.steps);
