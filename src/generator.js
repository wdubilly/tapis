// Générateur de séance.
import { pick } from './format.js';
import { t } from './i18n.js';
import { clampI, clampS } from './program.js';
import { paced } from './gait.js';

export const SAY = {
  wu:['Échauffement. On démarre en douceur, respire profondément.', 'On se met en route tranquillement. Relâche les épaules.', 'Échauffement : pas souples, regard loin devant.'],
  cd:['Retour au calme. Ralentis et laisse ton souffle revenir.', 'On termine en douceur. Bravo pour la séance !', 'Récupération : marche tranquille, détends les bras.'],
  up:['Ça monte ! Petits pas, buste droit.', 'Côte. Pousse sur les talons, ne t\'accroche pas aux barres.', 'La pente arrive. Garde un rythme régulier.'],
  rec:['Récupération sur le plat. Respire.', 'On souffle un peu avant la prochaine côte.', 'Plat : relâche les épaules et récupère.'],
  fast:['Accélère ! Marche rapide, bras actifs.', 'Allure vive, allonge le pas.', 'On envoie ! Marche dynamique.'],
  easy:['On ralentit. Récupère en marchant.', 'Allure tranquille, reprends ton souffle.'],
  steady:['Allure de croisière. Trouve ton rythme.', 'Rythme régulier, respiration ample.'],
  top:['Sommet de la séance : la pente la plus forte. Tiens bon !', 'C\'est le plus dur, courage !'],
};
// phrase du coach tirée au hasard, dans la langue de l'appli
const say = k => t(pick(SAY[k]));
export const GEN_N = {plat:'Plat varié', cotes:'Côtes', inter:'Intervalles', prog:'Montée progressive'};
export const LVL_N = ['facile', 'moyenne', 'soutenue'];
export function genProg(min, lvl, type) {
  const L = [{s:4, i:3}, {s:4.6, i:7}, {s:5.2, i:11}][lvl] || {s:4.6, i:7}, st = [];
  const add = (m, s, i, say = '') => { const d = Math.round(m * 2) * 30; if (d >= 30) st.push({d, s:Math.round(clampS(s) * 10) / 10, i:Math.round(clampI(i)), say}); };
  const wu = Math.max(3, Math.round(min * .12)), cd = Math.max(3, Math.round(min * .1)); let body = Math.max(4, min - wu - cd);
  add(wu, L.s - .6, 0, say('wu'));
  if (type === 'prog') {   // la pente monte jusqu'aux 2/3 puis redescend
    const n = Math.max(3, Math.round(body / 4)), m = body / n, peak = Math.round((n - 1) * .65);
    for (let k = 0; k < n; k++) { const f = k <= peak ? k / Math.max(peak, 1) : 1 - (k - peak) / (n - peak);
      add(m, L.s - .3 * f, 1 + (L.i + 3) * f, k === 1 ? say('up') : k === peak ? say('top') : k === peak + 1 ? t('Ça redescend progressivement. Garde la cadence.') : ''); }
  } else {
    const blk = {plat:[[5, L.s, 1, SAY.steady], [3, L.s + .5, 0, SAY.fast]], cotes:[[3, L.s - .4, L.i + 2, SAY.up], [2, L.s - .2, 1, SAY.rec]],
                 inter:[[2, L.s + .7, 1, SAY.fast], [2, L.s - .4, 0, SAY.easy]]}[type] || [[5, L.s, 1, SAY.steady]];
    for (let k = 0; body > .25; k++) { const [m, sp, i, bank] = blk[k % blk.length], mm = Math.min(m, body); add(mm, sp, i, k < 4 || Math.random() < .35 ? t(pick(bank)) : ''); body -= mm; }
  }
  add(cd, L.s - .8, 0, say('cd'));
  return {id:'p' + Date.now(), theme:{plat:'cote', cotes:'montagne', inter:'ville', prog:'montagne'}[type] || 'foret', name:t(GEN_N[type] || 'Séance') + ' · ' + min + ' min · ' + t(LVL_N[lvl]), steps:paced(st)};   // à l'allure du profil (gait.js)
}
