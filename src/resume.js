// Reprise d'un long parcours GPX : arrêté avant la fin, l'endroit atteint est gardé pour repartir de là la fois suivante.
import { total } from './program.js';
import { load, save } from './store.js';

const K = 'tapis.reprise.v1';   // {id du parcours : secondes de parcours atteintes}
export const resumeAt = p => p?.route ? load(K, {})[p.id] || 0 : 0;
export const forgetPlace = id => { const o = load(K, {}); delete o[id]; save(K, o); };
// gardé seulement après l'échauffement et 1 minute de marche ; oublié quand le parcours est fini
export function keepPlace(p, t, done) {
  const o = load(K, {});
  if (!p.route || done || t < p.steps[0].d + 60 || t >= total(p)) delete o[p.id]; else o[p.id] = Math.round(t);
  save(K, o);
}
