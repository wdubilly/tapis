// Affichage de l'onglet Séance.
import { $, PAUSE } from './dom.js';
import { inclineOf } from './adopt.js';
import { kcalMode } from './energy.js';
import { esc, fmt, n0, n1, nf, num } from './format.js';
import { FTMS } from './ftms.js';
import { t as tr } from './i18n.js';   // t est le temps écoulé dans gaugeUi()
import { dU, dst, sU, spd } from './units.js';
import { heart, live } from './live.js';
import { total } from './program.js';
import { clock, curProg, elapsed, run, stepEnd } from './runstate.js';
import { byDist, leftSec, remainSec } from './route-pace.js';
import { caption, scene } from './scene.js';
import { ctx, load } from './store.js';
import { Ct } from './cityview.js';
import { Mp } from './mapview.js';
import { Vd } from './video.js';
import { paced } from './pace.js';
import { stepGauge } from './steps.js';
const TWO = {minimumFractionDigits:2, maximumFractionDigits:2};

export function ui() {
  const p = run.prog && (run.on || run.acc) ? run.prog : paced(curProg());
  if (!p) return;
  const tot = total(p), t = Math.min(elapsed(), tot), k = run.on ? run.idx : -1;
  const sp = live.speed ?? (run.on && !run.paused ? run.s : 0);
  $('rem').textContent = fmt(remainSec(p, t, sp)); $('ela').textContent = fmt(byDist(p) && run.on ? clock() : t); stepGauge();
  const km = ctx.dev === FTMS && live.dist != null && run.on ? live.dist : run.dist;
  $('dist').textContent = num(dst(km), TWO) + ' ' + dU();
  $('climb').textContent = Math.round(run.climb) + ' m';
  $('kcal').textContent = Math.round(run.kcal);
  $('steps').textContent = nf(run.steps || 0);
  const hb = heart(), zr = run.on && run.zr; $('kcalL').textContent = kcalMode();
  $('hr').textContent = hb ? hb.v + (zr ? (hb.v > zr[1] ? ' ▲' : hb.v < zr[0] ? ' ▼' : ' ✓') : '') : '–';
  $('hrL').textContent = tr('Cœur') + (zr ? ' ' + zr[0] + '–' + zr[1] : '');
  $('stp').textContent = (k >= 0 ? k + 1 : '–') + '/' + p.steps.length;
  gaugeUi(p, t, k);
  $('spd').textContent = n1(spd(live.speed ?? (run.on && !run.paused ? run.s : 0))); $('spdU').textContent = sU();
  $('inc').textContent = n0(run.on ? inclineOf() : live.incline ?? 0);   // en séance, la pente comptée (un tapis qui annonce 0 % figé montre la consigne)
  $('spdT').textContent = run.on ? tr('cible {v}', {v: n1(spd(run.s)) + ' ' + sU()}) : tr('cible –');
  $('incT').textContent = run.on ? tr('cible {v}', {v: n0(run.i) + ' %'}) : tr('cible –');
  if (!$('v-run').hidden) { scene($('scn'), p, run.on || run.acc ? t : null); caption($('scap'), p); }
  Vd.hud(p, t, tot, k, km); Mp.sync(p, run.on || run.acc ? t : null); Ct.sync(run.dist, run.on && !run.paused ? (live.speed ?? run.s) : 0);   // distance tirée de la vitesse : le compteur du tapis avance souvent par paliers ou en retard
  if (run.on) {
    // la jauge montre déjà l'étape : ici seulement la pause et le commentaire du coach
    const st = p.steps[k], key = k + ':' + run.paused;
    if (st && ctx.lastStep !== key) {
      ctx.lastStep = key;
      $('stepnow').innerHTML = (run.paused ? '<b>En pause</b>' : '') + (st.say ? '<q>' + esc(st.say) + '</q>' : '');
    }
  }
  if (!run.on) $('tcd').hidden = true;
  $('go').textContent = tr(!run.on ? 'Démarrer' : run.paused ? 'Reprendre' : 'Pause');
  $('vgo').innerHTML = run.on && !run.paused ? PAUSE : '▶'; $('halt').disabled = $('vstop').disabled = !run.on; $('psel').disabled = $('pload').disabled = $('zsel').disabled = run.on;
  document.body.classList.toggle('running', run.on);
  for (const b of ['sm', 'sp', 'im', 'ip']) $(b).disabled = !run.on || run.paused;
}
// segments de la frise : largeur = durée, hauteur = pente (si tall), remplissage = temps écoulé dans l'étape
export function segs(p, t, tall) {
  const im = Math.max(1, ...p.steps.map(s => s.i)); let a = 0;
  return p.steps.map(s => { const f = Math.min(1, Math.max(0, (t - a) / s.d)), cur = run.on && t >= a && t < a + s.d; a += s.d;
    return '<div' + (cur ? ' class="cur"' : '') + ' style="flex:' + s.d + ' 1 0;height:' + (tall ? 30 + s.i / im * 70 : 100) + '%"><i style="width:' + (f * 100) + '%"></i></div>'; }).join('');
}
export function gaugeUi(p, t, k) {
  const kk = run.on ? k : run.acc ? p.steps.length - 1 : 0, st = p.steps[kk]; if (!st) return;
  const left = run.on ? stepEnd(p, kk) - t : run.acc ? 0 : st.d, nx = p.steps[kk + 1];
  $('gf').style.strokeDashoffset = 326.73 * (1 - left / st.d);
  $('gt').textContent = fmt(run.on ? leftSec(p, t, stepEnd(p, kk), live.speed ?? run.s) : left);
  $('gauge').classList.toggle('soon', run.on && !run.paused && left <= 10 && !!nx);
  $('gi').innerHTML = '<span class="mute">' + (run.on ? tr('Étape {k} / {n}', {k: kk + 1, n: p.steps.length}) : tr(run.acc ? 'Parcours terminé' : 'Première étape')) + '</span>' +
    '<b>' + n1(spd(st.s)) + ' ' + sU() + ' · ' + n0(st.i) + ' %</b>' +
    (nx ? '<span class="nx">' + tr('Ensuite : {v}', {v: n1(spd(nx.s)) + ' ' + sU() + ' · ' + n0(nx.i) + ' %'}) + '<br>' + tr('pendant {d}', {d: fmt(nx.d)}) + '</span>' : '<span class="nx">' + tr(run.acc && !run.on ? 'Bravo !' : 'Dernière étape') + '</span>');
  $('tl').innerHTML = segs(p, t, true);
}
export function fillSelect() {
  const v = $('psel').value || load('tapis.last', '');
  $('psel').innerHTML = ctx.progs.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + fmt(total(p)) + ')</option>').join('');
  if (ctx.progs.some(p => p.id === v)) $('psel').value = v;
  ui();
}
