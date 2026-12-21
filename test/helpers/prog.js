// Parcours de test courts et démarrage d'une séance complète.
import { ctx } from '../../src/store.js';
import { NOTAP, startRun } from '../../src/session.js';
// sans tapis, « Démarrer » propose le simulateur ; ces tests suivent la séance sans tapis (consignes seules)
NOTAP.sim = async () => {};
import { flush } from './reset.js';

export const STEPS = [{d: 60, s: 3, i: 0, say: 'Allez'}, {d: 60, s: 4, i: 5, say: ''}, {d: 60, s: 3, i: 0, say: ''}];
export const mkProg = (steps = STEPS, id = 't') => ({id, theme: 'foret', name: 'Test', steps: steps.map(s => ({...s}))});
export const useProg = (e, steps) => { const p = mkProg(steps); ctx.progs = [p]; e.el('psel').value = p.id; return p; };
// lance startRun et accepte la boîte de dialogue
export async function begin(e, accept = true) {
  const p = startRun(); await flush(); e.el(accept ? 'dlgok' : 'dlgno').onclick(); await p; await flush();
}
