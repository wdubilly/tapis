// Grande traversée : une longue randonnée (plus d'une heure de marche) se fait en plusieurs étapes. On choisit la longueur de l'étape
// du jour (30, 45 ou 60 min, ou tout d'un coup) ; à son terme la séance s'arrête d'elle-même et l'endroit atteint est gardé
// (resume.js) : la fois suivante, on repart de là. La carte montre l'avancement (étape, km faits sur le total), et l'arrivée,
// après plusieurs étapes, est saluée comme une traversée.
import { chips } from './chips.js';
import { $ } from './dom.js';
import { n1 } from './format.js';
import { t } from './i18n.js';
import { km, total } from './program.js';
import { kmAtTime } from './route-pace.js';
import { resumeAt } from './resume.js';
import { load, save, saveSet, set } from './store.js';
import { dU, dst } from './units.js';

const K = 'tapis.traversee.v1';   // {id de la randonnée : étapes déjà marchées}
/** Assez longue pour se faire en plusieurs fois. */
export const isLong = p => !!p?.route && total(p) >= 3600;
export const stagesOf = id => load(K, {})[id] || 0;
/** Fin d'une séance sur une longue randonnée : une étape de plus si l'endroit est gardé, remise à zéro à l'arrivée. */
export function stageDone(p, kept) {
  if (!isLong(p)) return 0;
  const o = load(K, {}), n = (o[p.id] || 0) + 1;
  if (kept) o[p.id] = n; else delete o[p.id];
  save(K, o); return n;
}
/** Durée de l'étape du jour pour ce parcours (0 : tout d'un coup). */
export const stageOf = p => isLong(p) ? set.stage || 0 : 0;
/** Les pastilles de l'étape du jour, dans les options de la séance (seulement pour une longue randonnée). */
export function stageChips(p) {
  $('ostagew').hidden = !isLong(p); if (!isLong(p)) return;
  chips('ostage', [['0', t('Tout d\'un coup')], ['1800', t('30 min')], ['2700', t('45 min')], ['3600', t('1 h')]], String(set.stage || 0));
  $('ostage').onchange = e => { set.stage = +e.target.value; saveSet(); };
}
/** Sur la carte d'une randonnée en cours de traversée : l'étape et les km faits, en barre. */
export function stageBar(p) {
  const at = resumeAt(p); if (!at || !isLong(p)) return '';
  const d = kmAtTime(p, at), all = km(p), pc = Math.round(d / all * 100);
  return '<div class="trav"><div class="travbar"><i style="width:' + pc + '%"></i></div><span>' + t('Étape {n} faite · {d} sur {all} {u}', {n: stagesOf(p.id), d: n1(dst(d)), all: n1(dst(all)), u: dU()}) + '</span></div>';
}
