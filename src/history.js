// Semaines, records et objectif hebdomadaire.
import { $ } from './dom.js';
import { esc, hm, n0, n1, nf, sum } from './format.js';
import { ctx, set } from './store.js';

export const weekStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const dfmt = ts => new Date(ts).toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'}) + ' · ' + new Date(ts).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
// records : [champ, libellé, format, nom prononcé]
export const RECS = [['km', 'Plus longue distance', v => n1(v) + ' km', 'distance'], ['climb', 'Plus de dénivelé', v => nf(v) + ' m', 'dénivelé'],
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
  $('hgoal').innerHTML = (old ? '<div class="note" style="margin-bottom:14px">Pense à exporter tes données de temps en temps : onglet Tapis, carte Sauvegarde.</div>' : '') +
    '<div class="card"><h2>Objectif de la semaine</h2>' +
    (g.gk ? bar(g.km, g.gk, n1(g.km) + ' / ' + n0(g.gk) + ' km') : '') + (g.gd ? bar(g.dp, g.gd, nf(g.dp) + ' / ' + nf(g.gd) + ' m de D+') : '') +
    (g.gk || g.gd ? '<p style="margin:0 0 12px"><b>' + (g.ok ? 'Objectif atteint cette semaine ! ' : '') + '</b>' +
      (streak ? 'Série : ' + streak + ' semaine' + (streak > 1 ? 's' : '') + ' d\'affilée.' : 'Atteins-le pour lancer une série de semaines.') + '</p>'
      : '<p class="mute" style="margin-top:0">Fixe-toi un objectif hebdomadaire en kilomètres, en dénivelé, ou les deux.</p>') +
    '<div class="form" style="margin:0"><div><label for="ggk">Km par semaine</label><input id="ggk" type="number" min="0" max="300" step="1" inputmode="numeric" value="' + (set.goalKm || '') + '" placeholder="Ex. 15"></div>' +
    '<div><label for="ggd">D+ par semaine (m)</label><input id="ggd" type="number" min="0" max="20000" step="50" inputmode="numeric" value="' + (set.goalDp || '') + '" placeholder="Ex. 800"></div></div></div>' +
    (ctx.hist.length ? '<div class="card"><h2>Records</h2><div class="recs">' + RECS.map(([f, l, fm]) => { const r = ctx.hist.reduce((a, x) => (+x[f] || 0) > (+a?.[f] || 0) ? x : a, null);
      return r ? '<div><b>' + fm(r[f]) + '</b>' + l + '<br>' + esc(new Date(r.at).toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric'})) + '</div>' : ''; }).join('') + '</div></div>' : '');
}
