// Mode débogage (Réglages › Tapis et sécurité) : sur l'écran Séance, ce que l'appli demande à côté de ce que mesure le tapis ; dans le
// journal, chaque phrase du coach avec ces deux vitesses. De quoi voir sur-le-champ si la voix, l'appli et le tapis disent la même chose.
import { $ } from './dom.js';
import { n1 } from './format.js';
import { t } from './i18n.js';
import { live } from './live.js';
import { log } from './log.js';
import { run } from './runstate.js';
import { set } from './store.js';
import { V } from './voice.js';

const num = v => v == null ? '—' : n1(v);
const sg = v => (v > 0 ? '+' : '') + n1(v || 0);
const ago = (at, now) => at ? Math.round((now - at) / 1000) + ' s' : '—';
/** Le cadre de l'écran Séance, tenu à jour à chaque tour de la séance. */
export function debugShow(now = Date.now()) {
  const el = $('dbg'); el.hidden = !set.debug || !run.on; if (el.hidden) return;
  el.textContent = [t('Appli : {s} km/h · {i} % (à la main {su} km/h, {tu} %)', {s: num(run.s), i: num(run.i), su: sg(run.su), tu: sg(run.tu)}),
    t('Tapis : {s} km/h · {i} %', {s: num(live.speed), i: num(live.incline)}),
    t('Consigne envoyée il y a {a}{p}', {a: ago(run.cmdAt, now), p: run.paused ? ' · ' + t('en pause') : ''})].join('\n');
}
export const initDebug = () => { V.onSay = txt => { if (set.debug) log('Voix :', txt, '| appli', num(run.s), '| tapis', num(live.speed)); }; };
