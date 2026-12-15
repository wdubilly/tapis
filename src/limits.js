// Les limites du tapis, rappelées à la connexion (onglet Tapis) : celles qu'il annonce (FTMS, plages de vitesse et de pente) à
// côté de celles de Treadtrek (Réglages › Tapis et sécurité). Une limite de Treadtrek plus large que le tapis est resserrée
// d'office (c'est plus sûr) ; une limite plus étroite, souvent choisie par prudence, n'est élargie que sur appui du bouton.
import { $ } from './dom.js';
import { saveSet, set } from './store.js';
import { L, t } from './i18n.js';
import { inSpd, sU } from './units.js';

/** Les limites annoncées par le tapis : vitesse min et max (km/h), pente max (%), ou undefined si rien n'est annoncé. */
export function announced(ranges = {}) {
  const [v, i] = [ranges['vitesse'], ranges['inclinaison']];
  return v && v[1] > 0 ? {smin: v[0], smax: v[1], ...(i && i[1] > 0 ? {imax: i[1]} : {})} : undefined;
}
/** Une vitesse affichée dans l'unité choisie, à la virgule de la langue. */
const sp = (kmh) => inSpd(kmh).toLocaleString(L.loc);
const differs = (a) => a.smin !== set.smin || a.smax !== set.smax || (a.imax !== undefined && a.imax !== set.imax);
const showFields = () => { $('lsmin').value = inSpd(set.smin); $('lsmax').value = inSpd(set.smax); $('limax').value = set.imax; };
/** Resserre les limites de Treadtrek sur celles du tapis là où elles sont plus larges (jamais l'inverse) ; vrai si l'une a changé. */
export function tighten(ranges) {
  const a = announced(ranges);
  if (!a) return false;
  const smax = Math.min(set.smax, a.smax);
  const next = {smin: Math.min(Math.max(set.smin, a.smin), smax), smax, imax: a.imax === undefined ? set.imax : Math.min(set.imax, a.imax)};
  if (next.smin === set.smin && next.smax === set.smax && next.imax === set.imax) return false;
  Object.assign(set, next); saveSet(); showFields();
  return true;
}
/** Le rappel des limites (HTML) ; `tightened` : elles viennent d'être resserrées. Le bouton n'élargit que sur demande. Vide sans annonce. */
export function limitsNote(ranges, tightened = false) {
  const a = announced(ranges);
  if (!a) return '';
  const u = sU(), pente = a.imax === undefined ? '' : t(', pente jusqu\'à {i} %', {i: a.imax});
  return '<div class="note">' + t('Ton tapis annonce : vitesse de {a} à {b} {u}', {a: sp(a.smin), b: sp(a.smax), u}) + pente + '.<br>' +
    t(tightened ? 'Limites de Treadtrek ajustées à ton tapis : vitesse de {a} à {b} {u}, pente jusqu\'à {i} %.' : 'Limites de Treadtrek : vitesse de {a} à {b} {u}, pente jusqu\'à {i} %.', {a: sp(set.smin), b: sp(set.smax), u, i: set.imax}) +
    (differs(a) ? ' <button id="blim">' + t('Reprendre celles du tapis') + '</button>' : '') + '</div>';
}
/** Un tapis sans pente motorisée : la pente des programmes devient un repère, à régler à la main (les pieds du tapis, une cale). */
export const noInclineNote = (dev) => dev?.noIncline ? '<div class="note">' + t('Ton tapis n\'a pas de pente motorisée : Treadtrek ne la commande pas. Les pentes du programme sont des repères, à régler à la main si ton tapis le permet.') + '</div>' : '';
/** Reprend les limites annoncées par le tapis, les enregistre et met à jour les champs des réglages. */
export function adoptLimits(ranges) {
  const a = announced(ranges);
  if (!a) return;
  Object.assign(set, {smin: Math.max(0.5, a.smin), smax: a.smax}, a.imax === undefined ? {} : {imax: a.imax}); saveSet(); showFields();
}
