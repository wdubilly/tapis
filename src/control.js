// Envoi des consignes de vitesse et de pente au tapis.
import { ui } from './display.js';
import { clampI, clampS } from './program.js';
import { run } from './runstate.js';
import { ctx } from './store.js';

/** Le pas de pente du tapis (%), tel qu'il l'annonce (FTMS) ; un demi-point sinon. Un tapis au point près ignore ou arrondit 0,5 %. */
export const iStep = () => Math.max(.5, ctx.dev?.ranges?.inclinaison?.[2] || .5);
/** Une pente que le tapis sait faire : bornée (clampI) et arrondie à son pas. */
export const fitI = i => clampI(Math.round(clampI(i) / iStep()) * iStep());
export async function applyTarget(s, i) {
  run.s = clampS(s); run.i = fitI(i); run.cmdAt = run.cmdIAt = Date.now();   // cmdAt, cmdIAt : adopt.js attend que le tapis ait rejoint la consigne
  if (ctx.dev && run.on && !run.paused) { await ctx.dev.setSpeed(run.s); await ctx.dev.setIncline(run.i); }
}
/** La pente seule (la rue en ville 3D) : la vitesse n'est pas renvoyée, et un réglage de vitesse fait sur le tapis reste repris (adopt.js). */
export async function applyIncline(i) {
  run.i = fitI(i); run.cmdIAt = Date.now();
  if (ctx.dev && run.on && !run.paused) await ctx.dev.setIncline(run.i);
}
// le tapis fait souvent un compte à rebours de 3 s au démarrage : on renvoie la consigne ensuite
export const resend = () => setTimeout(() => run.on && !run.paused && applyTarget(run.s, run.i), 3500);
export const nudge = (ds, di) => { if (!run.on || run.paused) return; run.tu += di; run.su += ds; applyTarget(run.s + ds, run.i + di); ui(); };   // tu et su : la pente et la vitesse ajoutées à la main, gardées quand la rue monte ou descend et d'une étape à l'autre
