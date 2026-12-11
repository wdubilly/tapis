// Plan d'entraînement sur plusieurs semaines.
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { esc, n0 } from './format.js';
import { GEN_N, LVL_N, genProg } from './generator.js';
import { weekStart } from './history.js';
import { showView } from './nav.js';
import { PLANS } from './plans.js';
import { ctx, savePlan, saveProgs, saveSet, set } from './store.js';

export const planNext = () => { if (!ctx.plan) return null; const P = PLANS[ctx.plan.id], w = Math.round((weekStart(Date.now()) - ctx.plan.start) / 6048e5);
  if (w >= P.w) return {P, w, end:true};
  const ss = P.s(w); return {P, w, ss, idx:ss.findIndex((_, k) => !ctx.plan.done.includes(w + '-' + k)), load:P.lest ? (ctx.plan.load0 || 5) + w : null}; };
export const sessName = ([m, l, t]) => GEN_N[t] + ' · ' + m + ' min · ' + LVL_N[l];
export function planDone(key) { if (ctx.plan && !ctx.plan.done.includes(key)) { ctx.plan.done.push(key); savePlan(); renderToday(); } }
export function preparePlan() {
  const n = planNext(); if (!n || n.end || n.idx < 0) return;
  const g = genProg(...n.ss[n.idx]); g.id = 'plan'; g.planKey = n.w + '-' + n.idx; g.name = 'Plan S' + (n.w + 1) + ' · ' + g.name;
  const k = ctx.progs.findIndex(p => p.id === 'plan'); if (k >= 0) ctx.progs[k] = g; else ctx.progs.unshift(g); saveProgs();
  if (n.load != null) { set.load = n.load; $('pload').value = n.load; saveSet(); }
  fillSelect(); $('psel').value = 'plan'; $('psel').onchange(); showView('run');
}
export function renderToday() {
  const n = planNext(), el = $('today'); el.hidden = !n;
  if (!n) return;
  el.innerHTML = n.end ? '<span class="grow"><b>Plan terminé, bravo !</b> Choisis un nouveau plan dans l\'onglet Parcours.</span>'
    : n.idx < 0 ? '<span class="grow"><b>Semaine ' + (n.w + 1) + ' du plan bouclée !</b> La suite lundi.</span>'
    : '<span class="grow">Plan · semaine ' + (n.w + 1) + '/' + n.P.w + ' · séance ' + (n.idx + 1) + '/' + n.ss.length + '<br><b>' + esc(sessName(n.ss[n.idx])) + '</b>' +
      (n.load != null ? ' · lest ' + n0(n.load) + ' kg' : '') + '</span><button class="pri" data-prep="1">Préparer</button>';
}
export function renderPlan() {
  const n = planNext(), el = $('plan');
  if (!n) { el.innerHTML = '<h2>Plan d\'entraînement</h2><p class="mute" style="margin-top:0">Un programme sur plusieurs semaines : l\'appli te propose à chaque fois la prochaine séance, et la coche quand tu l\'as faite.</p>' +
      '<div class="form"><div><label for="plsel">Plan</label><select id="plsel">' + Object.entries(PLANS).map(([k, P]) => '<option value="' + k + '">' + esc(P.n) + ' (' + P.w + ' sem.)</option>').join('') + '</select></div>' +
      '<div id="pll0"><label for="plload">Lest de départ (kg)</label><input id="plload" type="number" min="1" max="40" step="0.5" inputmode="decimal" value="' + (set.load || 5) + '"></div></div>' +
      '<p class="mute" id="pldesc"></p><button class="pri" data-plgo="1">Commencer cette semaine</button>';
    const sync = () => { const P = PLANS[$('plsel').value]; $('pldesc').textContent = P.d; $('pll0').hidden = !P.lest; };
    $('plsel').onchange = sync; sync(); return; }
  el.innerHTML = '<h2>Plan : ' + esc(n.P.n) + '</h2>' +
    (n.end ? '<p><b>Plan terminé, bravo !</b> ' + ctx.plan.done.length + ' séances faites.</p>'
      : '<p class="mute" style="margin:0">Semaine ' + (n.w + 1) + ' sur ' + n.P.w + (n.load != null ? ' · lest conseillé ' + n0(n.load) + ' kg' : '') + '</p><ul class="plweek">' +
        n.ss.map((x, k) => '<li class="' + (ctx.plan.done.includes(n.w + '-' + k) ? 'ok' : k === n.idx ? 'nx' : '') + '">' + esc(sessName(x)) + '</li>').join('') + '</ul>') +
    '<div class="row">' + (!n.end && n.idx >= 0 ? '<button class="pri grow" data-prep="1">Préparer la prochaine séance</button>' : '') + '<button data-plstop="1">' + (n.end ? 'Choisir un autre plan' : 'Arrêter le plan') + '</button></div>';
}
