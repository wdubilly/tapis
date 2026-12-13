// Les limites du tapis, rappelées à la connexion (onglet Tapis) : celles qu'il annonce (FTMS, plages de vitesse et de pente) à
// côté de celles de Treadtrek (Réglages › Tapis et sécurité). Si elles diffèrent, un bouton reprend celles du tapis : rien ne
// change sans que l'utilisateur le demande.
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
/** Le rappel des limites (HTML), et le bouton pour reprendre celles du tapis quand elles diffèrent ; vide sans annonce. */
export function limitsNote(ranges) {
  const a = announced(ranges);
  if (!a) return '';
  const u = sU(), pente = a.imax === undefined ? '' : t(', pente jusqu\'à {i} %', {i: a.imax});
  return '<div class="note">' + t('Ton tapis annonce : vitesse de {a} à {b} {u}', {a: sp(a.smin), b: sp(a.smax), u}) + pente + '.<br>' +
    t('Limites de Treadtrek : vitesse de {a} à {b} {u}, pente jusqu\'à {i} %.', {a: sp(set.smin), b: sp(set.smax), u, i: set.imax}) +
    (differs(a) ? ' <button id="blim">' + t('Reprendre celles du tapis') + '</button>' : '') + '</div>';
}
/** Reprend les limites annoncées par le tapis, les enregistre et met à jour les champs des réglages. */
export function adoptLimits(ranges) {
  const a = announced(ranges);
  if (!a) return;
  Object.assign(set, {smin: Math.max(0.5, a.smin), smax: a.smax}, a.imax === undefined ? {} : {imax: a.imax}); saveSet();
  $('lsmin').value = inSpd(set.smin); $('lsmax').value = inSpd(set.smax); $('limax').value = set.imax;
}
