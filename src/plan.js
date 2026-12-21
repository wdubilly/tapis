// Plan d'entraînement sur plusieurs semaines.
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { esc, n0, n1, nf } from './format.js';
import { stepsProg } from './steps.js';
import { FEELS } from './feel.js';
import { calHtml } from './plancal.js';
import { dU, dst } from './units.js';
import { GEN_N, LVL_N, genProg } from './generator.js';
import { weekStart } from './history.js';
import { t } from './i18n.js';
import { showView } from './nav.js';
import { PLANS } from './plans.js';
import { ctx, savePlan, saveProgs, saveSet, set } from './store.js';

export const planNext = () => { if (!ctx.plan) return null; const P = PLANS[ctx.plan.id], w = Math.round((weekStart(Date.now()) - ctx.plan.start) / 6048e5);
  if (w >= P.w) return {P, w, end:true};
  const ss = P.s(w); return {P, w, ss, idx:ss.findIndex((_, k) => !ctx.plan.done.includes(w + '-' + k)), load:P.lest ? (ctx.plan.load0 || 5) + w : null}; };
const sessLabel = ([m, , ty, n]) => n ? t('{n} pas', {n: nf(n)}) : t(GEN_N[ty]) + ' · ' + m + ' min';
export const sessName = x => sessLabel(x) + ' · ' + t(LVL_N[x[1]]);
const lvlTag = l => '<span class="ftag l' + l + '">' + t(LVL_N[l]) + '</span>';
/** Plan choisi dans la liste (avant de commencer). */
export const PICK = {id: Object.keys(PLANS)[0]};
const ALL = P => [...Array(P.w === Infinity ? 1 : P.w).keys()].flatMap(w => P.s(w));
/** Niveau d'un plan : la moyenne de ses séances. */
const planLvl = P => { const a = ALL(P); return Math.round(a.reduce((s, x) => s + x[1], 0) / a.length); };
const weeks = P => P.w === Infinity ? '∞' : P.w;
/** Séances manquées la semaine d'avant (pour proposer de décaler le plan) ; 0 la première semaine. */
export const missed = n => n.w > 0 ? n.P.s(n.w - 1).filter((_, k) => !ctx.plan.done.includes(n.w - 1 + '-' + k)).length : 0;
/** Décale le plan d'une semaine : la semaine passée revient, ses séances faites restent cochées. */
export function shiftPlan() { ctx.plan.start += 6048e5; savePlan(); renderPlan(); renderToday(); }
/** Bilan du plan : séances, distance, dénivelé, calories et ressentis depuis son début. */
export function planReport() {
  const h = ctx.hist.filter(r => r.plan && r.at >= ctx.plan.start), sum = f => h.reduce((s, r) => s + (r[f] || 0), 0);
  const feels = FEELS.map(([e], i) => [e, h.filter(r => r.feel === i + 1).length]).filter(([, c]) => c).map(([e, c]) => e + ' ' + c).join(' · ');
  return t('{n} séances, {km} {u}, {dp} m de dénivelé, {kcal} kcal.', {n: h.length, km: n1(dst(sum('km'))), u: dU(), dp: Math.round(sum('climb')), kcal: Math.round(sum('kcal'))}) + (feels ? ' ' + feels : '');
}
export function planDone(key) { if (ctx.plan && !ctx.plan.done.includes(key)) { ctx.plan.done.push(key); savePlan(); renderToday(); } }
export function preparePlan() {
  const n = planNext(); if (!n || n.end || n.idx < 0) return;
  const [m, l, ty, steps] = n.ss[n.idx], lv = Math.max(0, Math.min(2, l + (ctx.plan.adj || 0))), g = steps ? stepsProg(steps, lv, ty) : genProg(m, lv, ty);   // niveau ajusté au ressenti (feel.js)
  g.id = 'plan'; g.planKey = n.w + '-' + n.idx; g.name = t('Plan S{w}', {w: n.w + 1}) + ' · ' + g.name;
  const k = ctx.progs.findIndex(p => p.id === 'plan'); if (k >= 0) ctx.progs[k] = g; else ctx.progs.unshift(g); saveProgs();
  if (n.load != null) { set.load = n.load; $('pload').value = n.load; saveSet(); }
  fillSelect(); $('psel').value = 'plan'; $('psel').onchange(); showView('run');
}
export function renderToday() {
  const n = planNext(), el = $('today'); el.hidden = !n;
  if (!n) return;
  el.innerHTML = n.end ? '<span class="grow"><b>' + t('Plan terminé, bravo !') + '</b> ' + t('Choisis un nouveau plan dans l\'onglet Parcours.') + '</span>'
    : n.idx < 0 ? '<span class="grow"><b>' + t('Semaine {w} du plan bouclée !', {w: n.w + 1}) + '</b> ' + t('La suite lundi.') + '</span>'
    : '<span class="grow">' + t('Plan · semaine {w}/{nw} · séance {s}/{ns}', {w: n.w + 1, nw: weeks(n.P), s: n.idx + 1, ns: n.ss.length}) + '<br><b>' + esc(sessName(n.ss[n.idx])) + '</b>' +
      (n.load != null ? ' · ' + t('lest {kg} kg', {kg: n0(n.load)}) : '') + '</span><button class="pri" data-prep="1">' + t('Préparer') + '</button>';
}
/** Accueil (Marcher) : une ligne, « ▶ plan : séance du jour », qui la prépare ; rien si la semaine est bouclée ou le plan fini. */
function renderHomePlan(n) {
  const on = !!n && !n.end && n.idx >= 0; $('pplan').hidden = !on;
  $('pplan').innerHTML = on ? '▶ ' + esc(t(n.P.n)) + ' : <span>' + esc(sessLabel(n.ss[n.idx])) + '</span>' : '';
}
/** Avancement : une case par semaine (finie, en cours), et les séances faites sur le total. */
function progress(n) {
  const P = n.P, d = ctx.plan.done.length;
  if (P.w === Infinity) return '<p class="mute plcount">' + t('{n} séances faites', {n: d}) + '</p>';
  const all = ALL(P).length, wk = w => P.s(w).every((_, k) => ctx.plan.done.includes(w + '-' + k));
  return '<div class="plprog" role="img" aria-label="' + esc(t('{d} séances sur {n}', {d, n: all})) + '">' + [...Array(P.w).keys()].map(w => '<i class="' + (wk(w) ? 'ok' : w === n.w ? 'nx' : '') + '"></i>').join('') +
    '</div><p class="mute plcount">' + t('Semaine {w} sur {nw}', {w: Math.min(n.w + 1, P.w), nw: P.w}) + ' · ' + t('{d} séances sur {n}', {d, n: all}) + '</p>';
}
const card = ([k, P]) => '<button type="button" class="plcard" data-plpick="' + k + '" aria-pressed="' + (k === PICK.id) + '"><b>' + esc(t(P.n)) + '</b><span class="mute">' + esc(t(P.d)) +
  '</span><span class="plmeta">' + (P.w === Infinity ? t('sans fin') : t('{n} sem.', {n: P.w})) + ' · ' + t('{n} séances par semaine', {n: P.s(0).length}) + ' ' + lvlTag(planLvl(P)) + '</span></button>';
export function renderPlan() {
  const n = planNext(), el = $('plan'); renderHomePlan(n);
  if (!n) { const P = PLANS[PICK.id]; el.innerHTML = '<h2>' + t('Training mood') + '<small>' + t('Plan sur plusieurs jours') + '</small></h2><p class="mute" style="margin-top:0">' + t('Un programme sur plusieurs semaines : l\'appli te propose à chaque fois la prochaine séance, et la coche quand tu l\'as faite.') + '</p>' +
      '<div class="plcards" role="group" aria-label="' + t('Plan') + '">' + Object.entries(PLANS).map(card).join('') + '</div>' +
      (P.lest ? '<div class="form"><div><label for="plload">' + t('Lest de départ (kg)') + '</label><input id="plload" type="number" min="1" max="40" step="0.5" inputmode="decimal" value="' + (set.load || 5) + '"></div></div>' : '') +
      '<button class="pri wide" data-plgo="1">' + t('Commencer « {p} » cette semaine', {p: t(P.n)}) + '</button>'; return; }
  el.innerHTML = '<h2>' + t('Training mood') + '<small>' + esc(t(n.P.n)) + '</small></h2>' +
    (n.end ? '<p><b>' + t('Plan terminé, bravo !') + '</b> ' + esc(planReport()) + '</p>'
      : progress(n) + (n.load != null ? '<p class="mute">' + t('lest conseillé {kg} kg', {kg: n0(n.load)}) + '</p>' : '') + '<ul class="plweek">' +
        n.ss.map((x, k) => { const ok = ctx.plan.done.includes(n.w + '-' + k); return '<li class="' + (ok ? 'ok' : k === n.idx ? 'nx' : '') + '"><span class="grow">' + esc(sessLabel(x)) + '</span>' + lvlTag(x[1]) +
          (k === n.idx ? '<button class="pri" data-prep="1" aria-label="' + esc(t('Préparer la prochaine séance')) + '">▶</button>' : '') + '</li>'; }).join('') + '</ul>' +
        (n.idx >= 0 ? '<button class="pri wide" data-prep="1">' + t('Préparer la prochaine séance') + '</button>' : '<p class="mute">' + t('Semaine {w} du plan bouclée !', {w: n.w + 1}) + ' ' + t('La suite lundi.') + '</p>')) +
    (n.end ? '' : calHtml(ctx.plan, n.ss.length)) +
    (!n.end && missed(n) ? '<p class="mute">' + t('{n} séance(s) manquée(s) la semaine dernière.', {n: missed(n)}) + ' <button data-plshift="1">' + t('Décaler le plan d\'une semaine') + '</button></p>' : '') +
    '<button class="' + (n.end ? 'pri wide' : 'linkstop') + '" data-plstop="1">' + t(n.end ? 'Choisir un autre plan' : 'Arrêter le plan') + '</button>';
}
