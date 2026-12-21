// Enregistrement d'une séance terminée : records, objectif de la semaine, plan.
import { BONUS, challenge } from './weekly.js';
import { RECS, goalState, weekStart } from './history.js';
import { t } from './i18n.js';
import { planDone } from './plan.js';
import { refOf } from './feelshare.js';
import { total } from './program.js';
import { run, walked } from './runstate.js';
import { ctx, saveHist } from './store.js';
import { resumeAt } from './resume.js';
import { V } from './voice.js';
import { SIM } from './sim.js';
import { tapTotals } from './tapmetrics.js';
import { credits, wonSay } from './unlock.js';

export function recordSession(done) {
  const p = run.prog;
  const sp = run.samples.map(x => x[1]);
  const r = {id:'s' + run.startAt, at:run.startAt, name:p.name, theme:p.theme, done:!!done, part:run.off > 0 || resumeAt(p) > 0, dur:Math.round(walked()), load:run.load || 0,
    km:Math.round(run.dist * 1000) / 1000, climb:Math.round(run.climb), kcal:Math.round(run.kcal),
    avg:walked() > 0 ? Math.round(run.dist / walked() * 36000) / 10 : 0, maxS:Math.max(0, ...sp), maxI:Math.max(0, ...run.samples.map(x => x[2])),
    steps:Math.round(run.steps), hrAvg:run.hrT > 30 ? Math.round(run.hrSum / run.hrT) : 0, hrMax:run.hrT > 30 ? run.hrMax : 0, samples:run.samples};
  r.salle = p.city ? 'ville' : p.route ? 'nature' : run.planKey ? 'training' : 'fitness'; if (p.city) r.city = p.city;   // sa salle (onglet Marcher, salles.js)
  // pas un vrai tapis (simulateur, rien de connecté) : ni XP ni ville gagnée (unlock.js). Un tapis sans Bluetooth compte si une ceinture
  // cardio montre un vrai effort (au moins la moitié de la séance, 85 bpm de moyenne), sinon sur la parole de l'utilisateur (honor.js)
  if (ctx.dev === SIM && SIM.manual) r.manual = true;
  if (!ctx.dev || ctx.dev === SIM && !(r.manual && run.hrT >= walked() / 2 && r.hrAvg >= 85)) r.sim = true;
  const tap = tapTotals(); if (tap) r.tap = tap;   // ce que le tapis a compté lui-même (tapmetrics.js)
  if (run.zr) r.zone = run.zr.join('-');
  if (run.planKey) r.plan = run.planKey;
  const ref = refOf(p, run.planKey); if (ref) r.ref = ref;   // pour le partage anonyme des ressentis (feelshare.js), s'il est choisi
  // records et objectif de la semaine, annoncés après le bilan
  const recs = RECS.filter(([f]) => ctx.hist.length && r[f] > 0 && r[f] > Math.max(...ctx.hist.map(x => +x[f] || 0))).map(x => x[3]);
  const wk = weekStart(Date.now()), before = goalState(ctx.hist.filter(x => x.at >= wk)), had = credits(), dare = challenge(ctx.hist).done;
  ctx.hist.unshift(r); saveHist();
  const won = credits() - had;
  const after = goalState(ctx.hist.filter(x => x.at >= wk));
  if (run.planKey && (done || run.acc >= .8 * total(p))) planDone(run.planKey);
  V.say((recs.length ? t('Nouveau record de {r} !', {r: recs.map(x => t(x)).join(' ' + t('et de') + ' ')}) + ' ' : '') + (after.ok && !before.ok ? t('Objectif de la semaine atteint, bravo !') : '') +
    (!dare && challenge(ctx.hist).done ? ' ' + t('Défi de la semaine réussi : {x} XP de plus !', {x: BONUS}) + ' ' : '') +
    (won ? ' ' + wonSay(won) : ''));
}
