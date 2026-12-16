// État de la séance en cours et repères dans un parcours.
import { $ } from './dom.js';
import { byDist, timeAtKm } from './route-pace.js';
import { ctx } from './store.js';

export const run = {on:false, paused:false, acc:0, off:0, t0:0, idx:-1, prog:null, dist:0, climb:0, kcal:0, lastT:0, s:0, i:0, wake:null, timer:null, said:new Set(), samples:[], startAt:0, nextSample:0, real:0, d0:0};
// temps de programme : l'horloge, sauf sur un parcours (tracé, ville) où il suit la distance marchée (voir route-pace.js)
export const elapsed = () => byDist(run.prog) && run.on ? timeAtKm(run.prog, run.d0 + run.dist) : run.acc + (run.on && !run.paused ? (Date.now() - run.t0) / 1000 : 0);
/** Temps réellement marché (avec le décalage d'une reprise) : celui du chrono, des relevés et de l'enregistrement. */
export const clock = () => byDist(run.prog) ? run.off + run.real : elapsed();
/** Durée marchée aujourd'hui. */
export const walked = () => byDist(run.prog) ? run.real : run.acc - run.off;
export const curProg = () => ctx.progs.find(p => p.id === $('psel').value) || ctx.progs[0];
export const stepAt = (p, t) => { let a = 0; for (let k = 0; k < p.steps.length; k++) { a += p.steps[k].d; if (t < a) return k; } return -1; };
export const stepEnd = (p, k) => p.steps.slice(0, k + 1).reduce((a, s) => a + s.d, 0);
