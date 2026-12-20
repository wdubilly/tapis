// Semaines, records et objectif hebdomadaire.
import { $ } from './dom.js';
import { esc, hm, n0, n1, nf, sum } from './format.js';
import { L, t } from './i18n.js';
import { ctx, set } from './store.js';
import { U, dU, dst } from './units.js';
import { goalDays } from './steps.js';

export const weekStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const dfmt = ts => new Date(ts).toLocaleDateString(L.loc, {weekday:'short', day:'numeric', month:'short'}) + ' · ' + new Date(ts).toLocaleTimeString(L.loc, {hour:'2-digit', minute:'2-digit'});
// records : [champ, libellé, format, nom prononcé] (libellés en français, traduits à l'affichage)
export const RECS = [['km', 'Plus longue distance', v => n1(dst(v)) + ' ' + dU(), 'distance'], ['climb', 'Plus de dénivelé', v => nf(v) + ' m', 'dénivelé'],
  ['dur', 'Plus longue séance', v => hm(v), 'durée'], ['steps', 'Plus de pas', v => nf(v), 'pas'], ['load', 'Plus lourd lest', v => n0(v) + ' kg', 'lest']];
export const goalState = list => { const km = sum(list, 'km'), dp = sum(list, 'climb'), gk = +set.goalKm || 0, gd = +set.goalDp || 0;
  return {km, dp, gk, gd, ok:!!(gk || gd) && (!gk || km >= gk) && (!gd || dp >= gd)}; };
export function renderGoals() {
  const wk = weekStart(Date.now()), g = goalState(ctx.hist.filter(r => r.at >= wk));
  // série : semaines d'affilée où l'objectif est atteint (la semaine en cours compte si elle l'est déjà)
  let streak = 0;
  if (g.gk || g.gd) for (let k = g.ok ? 0 : 1; k < 104; k++) { const a = new Date(wk); a.setDate(a.getDate() - 7 * k); const b = new Date(a); b.setDate(b.getDate() + 7);
    if (goalState(ctx.hist.filter(r => r.at >= a.getTime() && r.at < b.getTime())).ok) streak++; else break; }
  const bar = (v, goal, txt) => '<div class="row"><span class="grow">' + txt + '</span><b>' + Math.min(100, Math.round(v / goal * 100)) + ' %</b></div>' +
    '<div class="goal' + (v >= goal ? ' ok' : '') + '"><i style="width:' + Math.min(100, v / goal * 100) + '%"></i></div>';
  const old = ctx.hist.length >= 5 && Date.now() - (set.lastBackup || 0) > 30 * 864e5;
  $('hgoal').innerHTML = (old ? '<div class="note" style="margin-bottom:14px">' + t('Pense à exporter tes données de temps en temps : Réglages › Mes données.') + '</div>' : '') +
    '<div class="card"><h2>' + t('Objectif de la semaine') + '</h2>' +
    (g.gk ? bar(g.km, g.gk, n1(dst(g.km)) + ' / ' + n0(dst(g.gk)) + ' ' + dU()) : '') + (g.gd ? bar(g.dp, g.gd, nf(g.dp) + ' / ' + nf(g.gd) + ' ' + t('m de D+')) : '') +
    (g.gk || g.gd ? '<p style="margin:0 0 12px"><b>' + (g.ok ? t('Objectif atteint cette semaine !') + ' ' : '') + '</b>' +
      (streak ? t(streak > 1 ? 'Série : {n} semaines d\'affilée.' : 'Série : {n} semaine d\'affilée.', {n: streak}) : t('Atteins-le pour lancer une série de semaines.')) + '</p>'
      : '<p class="mute" style="margin-top:0">' + t('Fixe-toi un objectif hebdomadaire en kilomètres, en dénivelé, ou les deux.') + '</p>') +
    '<div class="form" style="margin:0"><div><label for="ggk">' + (U.mi ? t('Miles par semaine') : t('Km par semaine')) + '</label><input id="ggk" type="number" min="0" max="300" step="1" inputmode="numeric" value="' + (set.goalKm ? Math.round(dst(set.goalKm)) : '') + '" placeholder="' + t('Ex. {n}', {n: U.mi ? 10 : 15}) + '"></div>' +
    '<div><label for="ggd">' + t('D+ par semaine (m)') + '</label><input id="ggd" type="number" min="0" max="20000" step="50" inputmode="numeric" value="' + (set.goalDp || '') + '" placeholder="' + t('Ex. {n}', {n: 800}) + '"></div>' +
    '<div><label for="ggs">' + t('Pas par jour') + '</label><input id="ggs" type="number" min="0" max="50000" step="500" inputmode="numeric" value="' + (set.stepGoal || '') + '" placeholder="' + t('Ex. {n}', {n: 10000}) + '"></div></div>' +
    (set.stepGoal ? '<p class="mute" style="margin:8px 0 0">' + t('Objectif de pas atteint {n} jour(s) sur les 7 derniers.', {n: goalDays()}) + '</p>' : '') + '</div>' +
    (ctx.hist.length ? '<div class="card"><h2>' + t('Records') + '</h2><div class="recs">' + RECS.map(([f, l, fm]) => { const r = ctx.hist.reduce((a, x) => (+x[f] || 0) > (+a?.[f] || 0) ? x : a, null);
      return r ? '<div><b>' + fm(r[f]) + '</b>' + t(l) + '<br>' + esc(new Date(r.at).toLocaleDateString(L.loc, {day:'numeric', month:'short', year:'numeric'})) + '</div>' : ''; }).join('') + '</div></div>' : '');
}
