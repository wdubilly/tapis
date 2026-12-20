// Ce que le tapis lui-même a compté pendant la séance (FTMS : distance, calories, temps), à côté de ce que compte l'appli : affiché dans
// l'historique (histview.js), pour voir d'un coup d'œil si les deux s'accordent. Ses compteurs partent de là où ils en sont (pas toujours
// de 0) et repartent parfois à 0 en cours de séance (arrêt sur le tapis) : seul ce qu'ils ont avancé compte.
import { live } from './live.js';
import { run } from './runstate.js';

const KEYS = ['dist', 'kcal', 'time'];
/** À chaque tour de la séance : les compteurs du tapis notés. */
export function tapTrack() {
  run.tap ||= {};
  for (const k of KEYS) {
    const v = live[k]; if (v == null) continue;
    const c = run.tap[k] ||= {acc: 0, from: v, last: v};
    if (v < c.last) { c.acc += c.last - c.from; c.from = v; }   // compteur remis à 0 : ce qu'il avait compté est gardé
    c.last = v;
  }
}
/** Ce que le tapis a compté : {km, kcal, dur} (seulement ce qu'il envoie), ou rien. */
export function tapTotals() {
  const got = k => run.tap?.[k] && run.tap[k].acc + run.tap[k].last - run.tap[k].from;
  const r = {}; if (run.tap?.dist) r.km = Math.round(got('dist') * 1000) / 1000; if (run.tap?.kcal) r.kcal = Math.round(got('kcal')); if (run.tap?.time) r.dur = got('time');
  return Object.keys(r).length ? r : null;
}
