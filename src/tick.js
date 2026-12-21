// Boucle de la séance (toutes les 250 ms) et annonces du coach.
import { adoptTreadmill, inclineOf } from './adopt.js';
import { applyTarget } from './control.js';
import { ui } from './display.js';
import { kcalPerSec, stepLen } from './energy.js';
import { minutes, phrase } from './format.js';
import { t as tr } from './i18n.js';
import { heart, live } from './live.js';
import { M } from './music.js';
import { clampI, clampS, total } from './program.js';
import { clock, elapsed, run, stepAt, stepEnd, walked } from './runstate.js';
import { remainSec } from './route-pace.js';
import { stopRun } from './session.js';
import { snap } from './snapshot.js';
import { beep } from './sound.js';
import { Vd } from './video.js';
import { V } from './voice.js';
import { who } from './who.js';
import { transition } from './transition.js';
import { tgtOf, zoneCtl } from './zone.js';
import { terrainCtl } from './street-grade.js';
import { Ct } from './cityview.js';
import { stepCoach } from './steps.js';
import { cue } from './runcoach.js';
import { beltWatch } from './beltwatch.js';
import { debugShow } from './debug.js';
import { tapTrack } from './tapmetrics.js';

// ville 3D avec relief : la pente suit la rue, la voix ne l'annonce pas avec l'étape
/** La suite est annoncée tant de secondes avant le changement d'étape. */
export const PRE_S = 15;
export const street = () => !!run.prog?.city && !!Ct.walk?.hasRelief;
export function coach(p, k, t) {
  const tot = total(p), left = stepEnd(p, k) - t, nx = p.steps[k + 1];
  const once = (key, txt) => { if (!run.said.has(key)) { run.said.add(key); V.say(txt); } };
  // la suite annoncée 15 s avant (la phrase prend 6 à 8 s : finie avant le 3, 2, 1), avec les valeurs qui seront appliquées (zone cardio et réglage à la main compris), puis comptée 3, 2, 1 (transition.js)
  if (nx && left <= PRE_S && p.steps[k].d >= 30) { const [ns, ni] = tgtOf(p, k + 1);
    once('pre' + k, tr('Prochaine étape dans 15 secondes : {etape}, pendant {duree}.', {etape: phrase(clampS(ns + run.su), clampI(ni + run.tu), street()), duree: minutes(nx.d)})); }
  if (tot >= 900 && t >= tot / 2 && left > PRE_S + 2) once('mid', tr('Mi-parcours{who}. Tu fais du bon travail, continue comme ça.', {who: who()}));
  if (tot >= 300 && remainSec(p, t, live.speed ?? run.s) <= 60 && left > PRE_S + 2) once('last', tr('Plus qu\'une minute{who} !', {who: who()}));
  const hr = heart();   // fréquence annoncée toutes les 5 minutes, hors des moments où le coach parle déjà
  if (hr && t >= run.nextHrSay && left > PRE_S + 5 && t - (stepEnd(p, k) - p.steps[k].d) > 15) { run.nextHrSay = t + 300; V.say(tr('Cœur à {v}.', {v: hr.v}), false, true); }
}
export function tick() {
  if (!run.on) return;
  const p = run.prog, t = elapsed(), k = stepAt(p, t);
  if (!run.paused) { const now = Date.now(), dt = (now - run.lastT) / 1000, sp = live.speed ?? run.s, inc = inclineOf();
    run.dist += sp * dt / 3600; run.real += dt; run.climb += sp / 3.6 * dt * Math.max(0, inc) / 100; run.lastT = now;
    const hr = heart()?.v || 0;
    if (sp > .3) { run.kcal += kcalPerSec(sp, inc, hr) * dt; run.steps += sp / 3.6 * dt / stepLen(sp); }
    if (hr) { run.hrSum += hr * dt; run.hrT += dt; run.hrMax = Math.max(run.hrMax, hr); }
    const ck = clock(); if (ck >= run.nextSample) { run.samples.push([Math.round(ck - run.off), Math.round(sp * 10) / 10, Math.round(inc * 10) / 10, hr]); run.nextSample = ck + 10; } }
  adoptTreadmill(); beltWatch(); debugShow(); tapTrack();
  if (k === -1 || p.stopSteps && run.steps >= p.stopSteps) { stopRun(true); return; }   // séance au nombre de pas : finie au compte
  if (run.stage && walked() >= run.stage && total(p) - run.acc > 300) { V.say(tr('Étape du jour terminée. On s\'arrête ici, la suite la prochaine fois.'), true); stopRun(false); return; }
  if (k !== run.idx) {
    run.idx = k; const st = p.steps[k], [ts, ti] = tgtOf(p, k); applyTarget(ts + run.su, ti + run.tu);   // le réglage fait à la main est gardé, comme la voix l'annonce
    // étape déjà annoncée et comptée : on confirme seulement, sans tout redire ; sinon (début, étape courte) l'annonce complète
    const told = k > 0 && run.said.has('pre' + (k - 1));
    const say = cue(p, k);   // à la course, une phrase de coureur (runcoach.js)
    V.say(told ? tr('C\'est parti.') + (say ? ' ' + say : '') : (say ? say + ' ' : k ? tr('Étape {k}.', {k: k + 1}) + ' ' : '') + tr('{etape}, pendant {duree}.', {etape: phrase(run.s, run.i, street()), duree: minutes(st.d)}), k > 0);
    if (k > 0) { beep(2); setTimeout(() => run.on && !run.paused && applyTarget(run.s, run.i), 3000); }
  }
  if (!run.paused) { coach(p, k, t); if (run.zr) zoneCtl(p, k, t); terrainCtl(tgtOf(p, k), p.steps[k].flat === true); stepCoach(); if (Date.now() - run.snapAt > 5000) snap(); }
  transition(p, k, t); M.update(); Vd.sync();
  ui();
  run.timer = setTimeout(tick, 250);
}
