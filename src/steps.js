// Pas : objectif du jour (10 000 par défaut, réglable avec les objectifs de l'historique, vide : aucun), qui additionne
// toutes les séances de la journée, et séances calées sur un nombre de pas (finies quand il est atteint).
import { $ } from './dom.js';
import { stepLen } from './energy.js';
import { nf } from './format.js';
import { genProg } from './generator.js';
import { t } from './i18n.js';
import { run } from './runstate.js';
import { ctx, load, save, set } from './store.js';
import { V } from './voice.js';

const day = ms => new Date(ms).toDateString(), goal = () => +set.stepGoal || 0;
/** Pas du jour : séances enregistrées aujourd'hui, plus celle en cours. */
export const todaySteps = (now = Date.now()) => ctx.hist.filter(r => day(r.at) === day(now)).reduce((s, r) => s + (r.steps || 0), 0) + (run.on ? Math.round(run.steps) : 0);
/** Jours des 7 derniers (aujourd'hui compris) où l'objectif est atteint. */
export function goalDays(now = Date.now()) {
  if (!goal()) return 0;
  const by = {}; for (const r of ctx.hist) if (now - r.at < 7 * 864e5) by[day(r.at)] = (by[day(r.at)] || 0) + (r.steps || 0);
  return Object.values(by).filter(n => n >= goal()).length;
}
/** La jauge de l'écran Séance : pas du jour sur l'objectif. */
export function stepGauge() {
  const g = goal(), n = todaySteps(), el = $('stepday'); el.hidden = !g || !(n || run.on); if (el.hidden) return;
  el.innerHTML = '<div class="row"><span class="grow">' + t('{n} / {g} pas aujourd\'hui', {n: nf(n), g: nf(g)}) + '</span><b>' + Math.min(100, Math.round(n / g * 100)) + ' %</b></div>' +
    '<div class="goal' + (n >= g ? ' ok' : '') + '"><i style="width:' + Math.min(100, n / g * 100) + '%"></i></div>';
}
/** Au départ : ce qu'il reste pour l'objectif du jour, s'il est entamé. */
export function stepTip() {
  const g = goal(), n = todaySteps();
  return g && n > 0 && n < g ? ' ' + t('Aujourd\'hui, {n} pas déjà : encore {r} pour tes {g}.', {n: nf(n), r: nf(g - n), g: nf(g)}) : '';
}
/** Pendant la marche : l'objectif atteint est salué, une fois par jour. */
export function stepCoach(now = Date.now()) {
  const g = goal(); if (!g || todaySteps(now) < g || load('tapis.stepsaid', '') === day(now)) return;
  save('tapis.stepsaid', day(now)); V.say(t('{g} pas aujourd\'hui, bravo !', {g: nf(g)}));
}
/** Séance calée sur un nombre de pas : sa durée vient de la cadence à l'allure du niveau (avec 10 % de marge), elle finit au compte. */
export function stepsProg(n, lvl, type = 'plat') {
  const sp = [4, 4.6, 5.2][lvl] ?? 4.6, perMin = sp / 3.6 / stepLen(sp) * 60, p = genProg(Math.max(10, Math.round(n / perMin * 1.1 / 5) * 5), lvl, type);
  p.stopSteps = n; p.name = t('{n} pas', {n: nf(n)}) + ' · ' + p.name.split(' · ').pop(); return p;
}
