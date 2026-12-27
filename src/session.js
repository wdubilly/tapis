// Démarrage, pause et arrêt d'une séance.
import { bindHonor, honorHtml } from './honor.js';
import { lostMsg, startSim } from './connection.js';
import { resend } from './control.js';
import { ask } from './dialog.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { fmt, minutes, n1, nf, phrase, sayDist, sn } from './format.js';
import { t } from './i18n.js';
import { M } from './music.js';
import { km, total } from './program.js';
import { recordSession } from './record.js';
import { keepPlace, resumeAt } from './resume.js';
import { stageDone, stageOf } from './traverse.js';
import { bindThanks, thanksHtml } from './thanks.js';
import { curProg, elapsed, run, walked } from './runstate.js';
import { kmAtTime } from './route-pace.js';
import { snap } from './snapshot.js';
import { applause, beep } from './sound.js';
import { countdown } from './countdown.js';
import { ctx, save, set } from './store.js';
import { tick } from './tick.js';
import { Orient } from './orient.js';
import { Vd } from './video.js';
import { V } from './voice.js';
import { who } from './who.js';
import { zoneRange } from './zone.js';
import { paced } from './pace.js';
import { dU, dst } from './units.js';
import { bindFeel, feelDialog, feelHtml, feelTip } from './feel.js';

/** Le bilan, la voix et les applaudissements passent d'abord : la fenêtre du ressenti s'ouvre un peu après. */
/** Pourquoi le tapis ou la montre disent souvent plus de calories (l'écart déroute). */
export const KCAL_WHY = 'Calories de l\'effort seul : le tapis ou une montre en affichent souvent plus, parfois le double, car ils comptent aussi le repos ou un poids par défaut.';
export const FEEL_DELAY_MS = 1500;
import { stepTip } from './steps.js';
import { bandOf, kindOf, tapOf, track } from './usage.js';

/** Sans tapis, « Démarrer » allume le simulateur (crochet : les tests suivent la séance sans tapis, consignes seules). */
export const NOTAP = {sim: startSim};
export async function startRun() {
  const p = paced(curProg()); if (!p || !p.steps.length) return;
  // le son se prépare pendant l'appui sur « Démarrer » : après les questions et le compte à rebours, le navigateur le refuserait
  if (M.mode !== 'off') M.prime();
  // sans tapis : essayer avec le simulateur (un tapis sans Bluetooth passe par « Mon tapis n'a pas de Bluetooth », le tapis réglé à la main)
  if (!ctx.dev) { if (!await ask(t('Aucun tapis connecté. Connecte-le avec le bouton en haut de l\'écran, ou essaie la séance avec le simulateur.'), t('Essayer avec le simulateur'))) return; await NOTAP.sim(); }
  else if (!await ask(t('Le tapis va démarrer. Pose les pieds sur les bords latéraux et vérifie que la clé de sécurité est attachée.'), t('C\'est parti'))) return;
  beep(1);
  V.say(t('On y va{who}. {nom}. {duree}, {dist}{lest}.', {who: who(), nom: p.name, duree: minutes(total(p)), dist: sayDist(km(p)),
    lest: set.load > 0 ? t(', avec {kg} kilos de lest', {kg: sn(set.load)}) : ''}) + feelTip(p.name) + stepTip(), true);
  // long parcours GPX arrêté en route : on peut repartir de l'endroit atteint (sans refaire l'échauffement)
  const at = resumeAt(p), off = at && await ask(t('Reprendre « {nom} » là où tu t\'étais arrêté ({pc} % du parcours) ou recommencer depuis le départ ?', {nom: p.name, pc: Math.round(at / total(p) * 100)}), t('Reprendre'), t('Recommencer')) ? at : 0;
  if (Vd.at() >= 1 && !await ask(t('Reprendre la vidéo à {at} ou la recommencer ?', {at: fmt(Vd.at())}), t('Reprendre'), t('Recommencer'))) Vd.forget();
  if (!await countdown()) return;
  V.say(t(off ? 'On reprend là où tu t\'étais arrêté. C\'est parti !' : 'C\'est parti !'));
  const zr = zoneRange(set.zone);
  Object.assign(run, {load:set.load,on:true, paused:false, acc:off, off, real:0, d0:kmAtTime(p, off), t0:Date.now(), idx:-1, prog:JSON.parse(JSON.stringify(p)), dist:0, climb:0, kcal:0, lastT:Date.now(), said:new Set(), samples:[], startAt:Date.now(), nextSample:off, hrSum:0, hrT:0, hrMax:0, nextHrSay:off + 300, steps:0,
    zr, zone:zr ? set.zone : '', zs:0, zi:0, tu:0, su:0, moved:false, beltStop:false, retried:false, tap:{}, tg:0, tAt:0, nextZ:off + (p.steps.length >= 3 && !off ? p.steps[0].d + 60 : 60), nextZSay:0, planKey:p.planKey || null, snapAt:0, stage:stageOf(p)});
  track('séance lancée', {type: kindOf(p), tapis: tapOf(ctx.dev), reprise: off ? 'oui' : 'non'});
  if (zr) V.say(t('Zone cardio : entre {a} et {b} battements. J\'ajuste la pente et la vitesse pour t\'y garder.', {a: zr[0], b: zr[1]}));
  try { run.wake = await navigator.wakeLock?.request('screen'); } catch {}
  Vd.begin(); M.start(); Vd.resume(); Orient.start(); Vd.theater(true);
  if (ctx.dev) { await ctx.dev.start(); resend(); }
  clearTimeout(run.timer); tick();
  // dit à voix haute, après l'annonce de la première étape (on marche, on ne lit pas l'écran)
  V.say(t('Tu peux changer la vitesse et la pente quand tu veux, avec les boutons de l\'appli ou ceux du tapis : je garde ton choix jusqu\'à la fin.'));
}
export async function pauseRun(silent) {
  if (!run.on) return;
  if (!run.paused) { run.acc = elapsed(); run.paused = true; M.pause(); snap(); if (!silent) { V.say('Pause.', true); if (ctx.dev) await ctx.dev.pause(); } }
  else { run.paused = false; run.moved = run.beltStop = false; run.t0 = Date.now(); run.lastT = Date.now(); $('lost').hidden = true; M.resume(); Orient.start(); Vd.theater(true); Vd.sound();
    V.say(t('On repart. {etape}.', {etape: phrase(run.s, run.i)}), true);
    if (ctx.dev) { await ctx.dev.start(); resend(); } }
  ui();
}
export async function stopRun(done) {
  if (!run.on) return;
  run.acc = Math.min(elapsed(), total(run.prog)); run.on = false; clearTimeout(run.timer); M.fadeOut(); Vd.finish(); Vd.theater(false); lostMsg('');
  // allée au bout, ou arrêtée dans ses toutes dernières minutes (le retour au calme) : rien à reprendre (modes.js, resume.js)
  const end = done || total(run.prog) - run.acc <= Math.max(120, total(run.prog) / 10);
  localStorage.removeItem('tapis.cur'); keepPlace(run.prog, run.acc, end);
  if (end) save('tapis.lastDone', run.prog.id); else localStorage.removeItem('tapis.lastDone');
  const dur = walked();   // temps marché aujourd'hui (une reprise part du milieu du parcours)
  track('séance terminée', {type: kindOf(run.prog), durée: bandOf(dur), 'au bout': end ? 'oui' : 'non', tapis: tapOf(ctx.dev)});
  try { await run.wake?.release(); } catch {} run.wake = null;
  if (ctx.dev) await ctx.dev.stop();
  beep(done ? 3 : 1); if (done) applause();
  V.say((done ? t('Parcours terminé, bravo{who} !', {who: who()}) : t('Séance arrêtée.')) + ' ' + t('{duree}, {pas} pas, {dist}', {duree: minutes(dur), pas: Math.round(run.steps), dist: sayDist(run.dist)}) +
    (run.climb >= 1 ? ' ' + t('et {m} mètres de dénivelé.', {m: Math.round(run.climb)}) : '.') +
    (run.hrT > 30 ? ' ' + t('Fréquence cardiaque moyenne : {v}.', {v: Math.round(run.hrSum / run.hrT)}) : ''), true);
  ui();
  const saved = dur >= 60, kept = resumeAt(run.prog) > 0, n = saved ? stageDone(run.prog, kept) : 0;   // grande traversée : étapes
  if (saved) recordSession(done);
  $('stepnow').innerHTML = '<b>' + t(done ? 'Parcours terminé' : n && kept ? 'Étape terminée' : 'Séance arrêtée') + '</b> · ' + fmt(dur) + ' · ' + t('{n} pas', {n: nf(run.steps)}) + ' · ' + n1(dst(run.dist)) + ' ' + dU() + ' · ' + t('D+ {m} m', {m: Math.round(run.climb)}) + ' · ' + Math.round(run.kcal) + ' kcal' +
    (run.hrT > 30 ? ' · ♥ ' + t('{v} moy.', {v: Math.round(run.hrSum / run.hrT)}) : '') + (saved ? '<br><span class="mute">' + t('Séance enregistrée dans l\'historique.') + ' ' + t(KCAL_WHY) + '</span>' : '') +
    (kept ? '<br><span class="mute">' + t(n ? 'Étape {n} faite : la prochaine fois, tu repars d\'ici.' : 'Endroit gardé : la prochaine fois, tu pourras reprendre ce parcours ici.', {n}) + '</span>' : '') +
    (done && n > 1 ? '<br><b>' + t('Traversée terminée en {n} étapes, bravo !', {n}) + '</b>' : '') +
    (saved ? honorHtml(ctx.hist[0]) + feelHtml() : '') + (done && saved ? thanksHtml(ctx.hist) : '');   // merci discret, après un parcours terminé seulement
  bindThanks(); if (saved) { bindHonor(); bindFeel(); setTimeout(() => !run.on && feelDialog(), FEEL_DELAY_MS); }
}
