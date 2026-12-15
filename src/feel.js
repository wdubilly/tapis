// Ressenti de fin de séance : un appui, facultatif, gardé dans l'historique (r.feel, de 1 « facile » à 4 « trop dur »).
// Il sert : le plan s'ajuste (deux séances du plan trop dures ou trop faciles de suite → un niveau de moins ou de plus),
// et le coach s'en souvient au départ du même parcours.
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { ctx, saveHist, savePlan } from './store.js';
import { shareFeels } from './feelshare.js';

export const FEELS = [['😌', 'Facile'], ['🙂', 'Bien'], ['😤', 'Dur'], ['🥵', 'Trop dur']];
export const feelIcon = r => FEELS[r.feel - 1]?.[0] || '';
export const feelHtml = () => '<div class="feel" id="feel"><span>' + esc(t('Comment c\'était ?')) + '</span>' +
  FEELS.map(([e, n], i) => '<button data-feel="' + (i + 1) + '">' + e + '<small>' + esc(t(n)) + '</small></button>').join('') + '</div>';

/** Le plan : un cran de moins après deux séances « trop dur » de suite, un de plus après deux « facile » (au plus un cran). */
export function planAdjust() {
  const P = ctx.plan; if (!P) return 0;
  const f = ctx.hist.filter(h => h.plan && h.feel && h.at > (P.adjAt || 0)).slice(0, 2);
  if (f.length < 2) return 0;
  const d = f.every(h => h.feel === 4) ? -1 : f.every(h => h.feel === 1) ? 1 : 0, adj = Math.max(-1, Math.min(1, (P.adj || 0) + d));
  if (!d || adj === (P.adj || 0)) return 0;
  P.adj = adj; P.adjAt = f[0].at; savePlan(); return d;
}
/** Note le ressenti de la séance qui vient de finir ; rend le mot affiché à la place des boutons. */
export function feel(v) {
  const r = ctx.hist[0]; if (!r) return '';
  r.feel = v; saveHist(); const d = r.plan ? planAdjust() : 0;
  return [t('Noté.'), [t('La prochaine fois, tu peux monter d\'un cran.'), t('Bonne séance !'), t('Bel effort !'), t('La prochaine fois, n\'hésite pas à baisser la vitesse ou la pente.')][v - 1],
    d < 0 ? t('Plan ajusté : les prochaines séances seront un peu plus faciles.') : d > 0 ? t('Plan ajusté : les prochaines séances seront un peu plus soutenues.') : ''].filter(Boolean).join(' ');
}
/** Note le ressenti, le partage si on l'a choisi, et remplace les boutons du bilan (s'ils sont encore là) par le mot. */
const answered = v => { const msg = feel(v), row = $('feel'); shareFeels(); if (row) row.innerHTML = '<span>' + esc(msg) + '</span>'; return msg; };
export function bindFeel() {
  const el = $('feel');   // appelé seulement quand le bilan montre les boutons (séance enregistrée)
  el.onclick = e => { const b = e.target.closest('button[data-feel]'); if (b) answered(+b.dataset.feel); };
}
/** Le même choix en fenêtre, à la fin d'une séance enregistrée : un appui, ou « Plus tard » (le bilan garde les boutons). */
export const FEEL_CLOSE_MS = 2500;
export function feelDialog() {
  const d = $('feeldlg'); $('feeldlgt').textContent = t('Comment c\'était ?'); $('feeldlgm').textContent = '';
  $('feeldlgb').innerHTML = FEELS.map(([e, n], i) => '<button data-feel="' + (i + 1) + '">' + e + '<small>' + esc(t(n)) + '</small></button>').join('');
  $('feeldlgb').onclick = e => { const b = e.target.closest('button[data-feel]'); if (!b) return; $('feeldlgb').innerHTML = ''; $('feeldlgm').textContent = answered(+b.dataset.feel); setTimeout(() => d.close(), FEEL_CLOSE_MS); };
  $('feelskip').onclick = () => d.close(); d.showModal();
}
/** Au départ d'un parcours déjà fait : le conseil tiré du dernier ressenti noté, ou rien. */
export function feelTip(name) {
  const f = ctx.hist.find(h => h.name === name && h.feel)?.feel;
  return f === 1 ? ' ' + t('La dernière fois, c\'était facile : tu peux monter d\'un cran avec le bouton plus.')
    : f === 4 ? ' ' + t('La dernière fois, c\'était trop dur : n\'hésite pas à ralentir avec le bouton moins.') : '';
}
