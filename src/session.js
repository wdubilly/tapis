// Démarrage, pause et arrêt d'une séance.
import { lostMsg } from './connection.js';
import { resend } from './control.js';
import { ask } from './dialog.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { fmt, minutes, n1, nf, phrase, sn } from './format.js';
import { M } from './music.js';
import { km, total } from './program.js';
import { recordSession } from './record.js';
import { curProg, elapsed, run } from './runstate.js';
import { snap } from './snapshot.js';
import { beep } from './sound.js';
import { countdown } from './countdown.js';
import { ctx, set } from './store.js';
import { tick } from './tick.js';
import { Orient } from './orient.js';
import { Vd } from './video.js';
import { V } from './voice.js';
import { who } from './who.js';
import { zoneRange } from './zone.js';

export async function startRun() {
  const p = curProg(); if (!p || !p.steps.length) return;
  if (!ctx.dev) { if (!await ask('Aucun tapis connecté. Lancer quand même la séance en minuteur seul ?', 'Lancer')) return; }
  else if (!await ask('Le tapis va démarrer. Pose les pieds sur les bords latéraux et vérifie que la clé de sécurité est attachée.', 'C\'est parti')) return;
  beep(1);
  V.say('On y va' + who() + '. ' + p.name + '. ' + minutes(total(p)) + ', ' + sn(Math.round(km(p) * 10) / 10) + ' kilomètres' +
    (set.load > 0 ? ', avec ' + sn(set.load) + ' kilos de lest' : '') + '.', true);
  if (Vd.at() >= 1 && !await ask('Reprendre la vidéo à ' + fmt(Vd.at()) + ' ou la recommencer ?', 'Reprendre', 'Recommencer')) Vd.forget();
  if (!await countdown()) return;
  V.say('C\'est parti !');
  const zr = zoneRange(set.zone);
  Object.assign(run, {load:set.load,on:true, paused:false, acc:0, t0:Date.now(), idx:-1, prog:JSON.parse(JSON.stringify(p)), dist:0, climb:0, kcal:0, lastT:Date.now(), said:new Set(), samples:[], startAt:Date.now(), nextSample:0, hrSum:0, hrT:0, hrMax:0, nextHrSay:300, steps:0,
    zr, zone:zr ? set.zone : '', zs:0, zi:0, nextZ:p.steps.length >= 3 ? p.steps[0].d + 60 : 60, nextZSay:0, planKey:p.planKey || null, snapAt:0});
  if (zr) V.say('Zone cardio : entre ' + zr[0] + ' et ' + zr[1] + ' battements. J\'ajuste la pente et la vitesse pour t\'y garder.');
  try { run.wake = await navigator.wakeLock?.request('screen'); } catch {}
  M.start(); Vd.resume(); Orient.start(); Vd.theater(true); Vd.unmute();
  if (ctx.dev) { await ctx.dev.start(); resend(); }
  clearTimeout(run.timer); tick();
}
export async function pauseRun(silent) {
  if (!run.on) return;
  if (!run.paused) { run.acc = elapsed(); run.paused = true; M.pause(); snap(); if (!silent) { V.say('Pause.', true); if (ctx.dev) await ctx.dev.pause(); } }
  else { run.paused = false; run.t0 = Date.now(); run.lastT = Date.now(); $('lost').hidden = true; M.resume(); Orient.start(); Vd.theater(true); Vd.unmute();
    V.say('On repart. ' + phrase(run.s, run.i) + '.', true);
    if (ctx.dev) { await ctx.dev.start(); resend(); } }
  ui();
}
export async function stopRun(done) {
  if (!run.on) return;
  run.acc = Math.min(elapsed(), total(run.prog)); run.on = false; clearTimeout(run.timer); M.stop(); Vd.sync(); Vd.save(); Vd.theater(false); Orient.stop(); lostMsg('');
  localStorage.removeItem('tapis.cur');
  try { await run.wake?.release(); } catch {} run.wake = null;
  if (ctx.dev) await ctx.dev.stop();
  beep(done ? 3 : 1);
  V.say((done ? 'Parcours terminé, bravo' + who() + ' ! ' : 'Séance arrêtée. ') + minutes(run.acc) + ', ' + Math.round(run.steps) + ' pas, ' + sn(Math.round(run.dist * 10) / 10) + ' kilomètres' +
    (run.climb >= 1 ? ' et ' + Math.round(run.climb) + ' mètres de dénivelé.' : '.') +
    (run.hrT > 30 ? ' Fréquence cardiaque moyenne : ' + Math.round(run.hrSum / run.hrT) + '.' : ''), true);
  ui();
  const saved = run.acc >= 60;
  if (saved) recordSession(done);
  $('stepnow').innerHTML = '<b>' + (done ? 'Parcours terminé' : 'Séance arrêtée') + '</b> · ' + fmt(run.acc) + ' · ' + nf(run.steps) + ' pas · ' + n1(run.dist) + ' km · D+ ' + Math.round(run.climb) + ' m · ' + Math.round(run.kcal) + ' kcal' +
    (run.hrT > 30 ? ' · ♥ ' + Math.round(run.hrSum / run.hrT) + ' moy.' : '') + (saved ? '<br><span class="mute">Séance enregistrée dans l\'historique.</span>' : '');
}
