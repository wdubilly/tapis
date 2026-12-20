// Onglet Historique : liste des séances, graphiques, export CSV.
import { shareCard } from './sharecard.js';
import { ask } from './dialog.js';
import { $ } from './dom.js';
import { download, esc, fmt, hm, n0, n1, nf, sum } from './format.js';
import { dfmt, renderGoals, weekStart } from './history.js';
import { L, retr, t } from './i18n.js';
import { ctx, saveHist, saveSet, set } from './store.js';
import { tcx } from './tcx.js';
import { THEMES } from './themes.js';
import { U, dU, dst, sU, spd, toKm } from './units.js';
import { FEELS, feelIcon } from './feel.js';

export function renderHist() {
  renderGoals();
  const stopped = ctx.hist.filter(r => !r.done).length; $('hclean').hidden = !stopped; $('hclean').textContent = t('Supprimer les séances arrêtées ({n})', {n: stopped});
  if (!ctx.hist.length) { $('hbody').innerHTML = '<div class="card"><b>' + t('Aucune séance pour l\'instant.') + '</b><p class="mute" style="margin-bottom:0">' + t('Chaque séance de plus d\'une minute est enregistrée ici automatiquement, avec sa durée, sa distance, son dénivelé et ses calories.') + '</p></div>'; return; }
  const wk = weekStart(Date.now()), cur = ctx.hist.filter(r => r.at >= wk);
  const weeks = Array.from({length:8}, (_, k) => { const d = new Date(wk); d.setDate(d.getDate() - 7 * (7 - k)); return d.getTime(); });
  const wkm = weeks.map((w, k) => sum(ctx.hist.filter(r => r.at >= w && r.at < (weeks[k + 1] ?? Infinity)), 'km'));
  const mx = Math.max(...wkm, .1);
  $('hbody').innerHTML =
    '<h2 style="font-size:16px;color:var(--mute)">' + t(cur.length > 1 ? 'Cette semaine · {n} séances' : 'Cette semaine · {n} séance', {n: cur.length}) + '</h2>' +
    '<div class="kpis odd">' + [[hm(sum(cur, 'dur')), t('de marche')], [n1(dst(sum(cur, 'km'))) + ' ' + dU(), t('parcourus')],
      [Math.round(sum(cur, 'climb')) + ' m', t('de dénivelé')], [Math.round(sum(cur, 'kcal')), t('kcal estimées')], [nf(sum(cur, 'steps')), t('pas')]].map(([v, l]) => '<div><b>' + v + '</b><span>' + l + '</span></div>').join('') + '</div>' +
    '<div class="card"><h2 style="font-size:16px">' + (U.mi ? t('Miles par semaine') : t('Kilomètres par semaine')) + '</h2><div class="weeks">' +
      weeks.map((w, k) => '<div' + (k === 7 ? ' class="cur"' : '') + '><em>' + (wkm[k] ? n1(dst(wkm[k])) : '') + '</em><i style="height:' + (wkm[k] / mx * 100) + '%"></i>' +
        new Date(w).toLocaleDateString(L.loc, {day:'numeric', month:'numeric'}) + '</div>').join('') + '</div></div>' +
    '<div class="kpis"><div><b>' + ctx.hist.length + '</b><span>' + t('séances au total') + '</span></div><div><b>' + n1(dst(sum(ctx.hist, 'km'))) + ' ' + dU() + '</b><span>' + t('au total') + '</span></div>' +
      '<div><b>' + hm(sum(ctx.hist, 'dur')) + '</b><span>' + t('au total') + '</span></div><div><b>' + Math.round(sum(ctx.hist, 'climb')) + ' m</b><span>' + t('de D+ au total') + '</span></div></div>' +
    ctx.hist.map(r => '<details class="card sess" data-id="' + esc(r.id) + '"><summary><span class="sw" style="background:' + (THEMES[r.theme] || THEMES.foret).ground + '"></span><div class="grow">' +
      '<b>' + esc(retr(r.name)) + '</b>' + (r.done ? '' : ' <span class="mute">' + t('(arrêtée)') + '</span>') + '<div class="mute">' + esc(dfmt(r.at)) + '</div>' +
      '<div class="chips">' + (r.feel ? '<span title="' + esc(t(FEELS[r.feel - 1][1])) + '">' + feelIcon(r) + '</span>' : '') + '<span><b>' + fmt(r.dur) + '</b></span><span><b>' + n1(dst(r.km)) + '</b> ' + dU() + '</span><span>' + t('D+ {m} m', {m: '<b>' + r.climb + '</b>'}) + '</span><span><b>' + r.kcal + '</b> kcal</span>' + (r.steps ? '<span>' + t('{n} pas', {n: '<b>' + nf(r.steps) + '</b>'}) + '</span>' : '') + (r.load ? '<span>' + t('Lest {kg} kg', {kg: '<b>' + n0(r.load) + '</b>'}) + '</span>' : '') + '</div></div></summary>' +
      '<div class="body"><div class="chips"><span>' + t('Vitesse moyenne') + ' <b>' + n1(spd(r.avg)) + '</b> ' + sU() + '</span><span>' + t('Vitesse max') + ' <b>' + n1(spd(r.maxS)) + '</b> ' + sU() + '</span><span>' + t('Pente max') + ' <b>' + n0(r.maxI) + '</b> %</span>' +
      (r.hrAvg ? '<span>' + t('Cœur moyen') + ' <b>' + r.hrAvg + '</b> bpm</span><span>' + t('Cœur max') + ' <b>' + r.hrMax + '</b> bpm</span>' : '') + '</div>' + tapRow(r) +
      '<svg aria-label="' + t('Vitesse, pente et fréquence cardiaque pendant la séance') + '"></svg><div class="row"><div class="legend grow"><span><i style="background:var(--acc)"></i>' + t('Vitesse') + '</span><span><i style="background:var(--mute)"></i>' + t('Pente') + '</span>' +
      (r.hrAvg ? '<span><i style="background:var(--ink)"></i>' + t('Cœur') + '</span>' : '') + '</div>' +
      '<button data-shr="' + esc(r.id) + '">' + t('Partager') + '</button><button data-tcx="' + esc(r.id) + '" title="' + t('Fichier pour Strava ou Garmin Connect') + '">TCX</button><button data-del="' + esc(r.id) + '">' + t('Supprimer') + '</button></div></div></details>').join('');
}
// l'appli et le tapis côte à côte : ce que chacun a compté (le tapis, seulement ce qu'il envoie)
const tapRow = r => !r.tap ? '' : '<table class="tapcmp"><tr><th></th><th>' + t('Appli') + '</th><th>' + t('Tapis') + '</th></tr>' +
  [['km', t('Distance'), v => n1(dst(v)) + ' ' + dU()], ['kcal', t('Calories'), v => v + ' kcal'], ['dur', t('Durée'), v => fmt(v)]].filter(([k]) => r.tap[k] != null)
    .map(([k, l, f]) => '<tr><td>' + l + '</td><td>' + f(r[k]) + '</td><td>' + f(r.tap[k]) + '</td></tr>').join('') + '</table>';
export function sessChart(svg, r) {
  const w = svg.clientWidth || 340, h = svg.clientHeight || 140, s = r.samples || [];
  if (s.length < 2) { svg.innerHTML = ''; return; }
  const T = Math.max(s.at(-1)[0], 1), ms = Math.max(...s.map(x => x[1]), 1), mi = Math.max(15, ...s.map(x => x[2]));
  const X = t => t / T * (w - 40) + 34, Ys = v => h - 18 - v / ms * (h - 30), Yi = v => h - 18 - v / mi * (h - 30);
  const pi = s.map((x, k) => (k ? 'L' : 'M') + X(x[0]).toFixed(1) + ',' + Yi(x[2]).toFixed(1)).join('');
  const ps = s.map((x, k) => (k ? 'L' : 'M') + X(x[0]).toFixed(1) + ',' + Ys(x[1]).toFixed(1)).join('');
  const hs = s.filter(x => x[3] > 0), hmin = Math.min(...hs.map(x => x[3])) - 10, hmax = Math.max(...hs.map(x => x[3])) + 5;
  const Yh = v => h - 18 - (v - hmin) / Math.max(hmax - hmin, 1) * (h - 30);
  let ph = '', pen = false;
  for (const x of s) { if (x[3] > 0) { ph += (pen ? 'L' : 'M') + X(x[0]).toFixed(1) + ',' + Yh(x[3]).toFixed(1); pen = true; } else pen = false; }
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="${pi}L${X(T)},${h - 18}L${X(0)},${h - 18}Z" fill="var(--mute)" opacity=".25"/><path d="${ps}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>` +
    (ph ? `<path d="${ph}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${w - 6}" y="${Yh(hmax - 5) - 4}" font-size="11" fill="var(--ink)" text-anchor="end">${hmax - 5} bpm</text>` : '') +
    `<line x1="34" x2="${w - 6}" y1="${h - 18}" y2="${h - 18}" stroke="var(--line)"/>` +
    `<text x="0" y="${Ys(ms) + 4}" font-size="11" fill="var(--acc)">${n1(ms)}</text><text x="0" y="${h - 14}" font-size="11" fill="var(--mute)">0</text>` +
    `<text x="${w - 6}" y="${h - 2}" font-size="11" fill="var(--mute)" text-anchor="end">${fmt(T)}</text>`;
}
export function bindHistory() {
  $('hgoal').onchange = e => { const v = Math.max(0, Math.round(+e.target.value || 0)) || '';
    if (e.target.id === 'ggk') set.goalKm = v && Math.round(toKm(v) * 10) / 10; else if (e.target.id === 'ggd') set.goalDp = v; else if (e.target.id === 'ggs') set.stepGoal = v; else return; saveSet(); renderGoals(); };
  $('hbody').addEventListener('toggle', e => { if (e.target.open) { const r = ctx.hist.find(x => x.id === e.target.dataset.id); if (r) sessChart(e.target.querySelector('svg'), r); } }, true);
  $('hbody').onclick = async e => {
    const sh = e.target.closest('button[data-shr]'); if (sh) { const r = ctx.hist.find(h => h.id === sh.dataset.shr); if (r) await shareCard(r); return; }   // le bilan en image
    const x = e.target.closest('button[data-tcx]');
    if (x) { const r = ctx.hist.find(h => h.id === x.dataset.tcx); if (r) download('marche-' + new Date(r.at).toLocaleString('sv-SE').slice(0, 16).replace(/\D/g, '') + '.tcx', tcx(r), 'application/vnd.garmin.tcx+xml'); return; }
    const b = e.target.closest('button[data-del]'); if (!b) return;
    if (!await ask(t('Supprimer cette séance de l\'historique ?'), t('Supprimer'))) return;
    ctx.hist = ctx.hist.filter(r => r.id !== b.dataset.del); saveHist(); renderHist(); };
  $('hclean').onclick = async () => { const n = ctx.hist.filter(r => !r.done).length;
    if (!await ask(n > 1 ? t('Supprimer les {n} séances arrêtées de l\'historique ? Les séances terminées sont conservées.', {n}) : t('Supprimer la séance arrêtée de l\'historique ? Les séances terminées sont conservées.'), t('Supprimer'))) return;
    ctx.hist = ctx.hist.filter(r => r.done); saveHist(); renderHist(); };
  $('hexp').onclick = () => {
    const rows = [['date', 'parcours', 'terminee', 'duree_s', 'distance_km', 'denivele_m', 'kcal', 'vitesse_moy_kmh', 'vitesse_max_kmh', 'pente_max_pct', 'lest_kg', 'fc_moy', 'fc_max', 'pas'],
      ...ctx.hist.map(r => [new Date(r.at).toLocaleString('sv-SE'), '"' + r.name.replace(/"/g, '""') + '"', r.done ? 1 : 0, r.dur, r.km, r.climb, r.kcal, r.avg, r.maxS, r.maxI, r.load || 0, r.hrAvg || '', r.hrMax || '', r.steps || ''])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.join(';')).join('\n')], {type:'text/csv'}));
    a.download = 'seances-tapis.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}
