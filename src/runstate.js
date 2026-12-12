// État de la séance en cours et repères dans un parcours.
import { $ } from './dom.js';
import { ctx } from './store.js';

export const run = {on:false, paused:false, acc:0, off:0, t0:0, idx:-1, prog:null, dist:0, climb:0, kcal:0, lastT:0, s:0, i:0, wake:null, timer:null, said:new Set(), samples:[], startAt:0, nextSample:0};
export const elapsed = () => run.acc + (run.on && !run.paused ? (Date.now() - run.t0) / 1000 : 0);
export const curProg = () => ctx.progs.find(p => p.id === $('psel').value) || ctx.progs[0];
export const stepAt = (p, t) => { let a = 0; for (let k = 0; k < p.steps.length; k++) { a += p.steps[k].d; if (t < a) return k; } return -1; };
export const stepEnd = (p, k) => p.steps.slice(0, k + 1).reduce((a, s) => a + s.d, 0);
