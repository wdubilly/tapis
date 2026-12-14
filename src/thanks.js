// Soutien (donationware), en fin de parcours terminé, jamais pendant la marche, tout reste dans le téléphone :
// - seulement aux fidèles : au moins 3 jours de marche différents, étalés sur 2 semaines ou plus ;
// - au bon moment : un cap de distance franchi, un record de distance, ou à défaut après 10 séances terminées ;
// - en deux temps : « Treadtrek te plaît ? » Oui → le lien de don ; Bof → « dis-nous ce qui manque » (contact) ;
// - au plus tous les 75 jours ; plus jamais après « Soutenir » ou « Ne plus afficher » ;
// - après « Soutenir », un vrai merci à la séance terminée suivante, une fois.
import { DON_URL } from './config.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { L, t } from './i18n.js';
import { load, save } from './store.js';

export const LOYAL_DAYS = 3, LOYAL_SPAN_MS = 14 * 86400e3, THANKS_AFTER = 10, THANKS_EVERY_MS = 75 * 86400e3, MILESTONES = [50, 100, 250, 500, 1000, 2000];
const KEY = 'tapis.don', day = ms => new Date(ms).toDateString();

/** Fidèle : assez de jours de marche différents, sur une durée suffisante. */
export function loyal(hist) {
  const at = hist.map(h => h.at).filter(Boolean);
  return new Set(at.map(day)).size >= LOYAL_DAYS && Math.max(...at) - Math.min(...at) >= LOYAL_SPAN_MS;
}
/** Moment de fierté de la séance qui vient de finir (hist[0]) : cap de distance franchi, ou record de distance. */
export function pride(hist) {
  const km = hist.reduce((s, h) => s + (h.km || 0), 0), last = hist[0]?.km || 0, cap = MILESTONES.findLast(m => km >= m && km - last < m);
  if (cap) return t('Bravo, {n} km avec Treadtrek !', {n: cap});
  return hist.length > 4 && hist.slice(1).every(h => (h.km || 0) < last) ? t('Bravo, ta plus longue marche avec Treadtrek !') : '';
}
const box = (inner) => '<div class="note" id="thanks">' + inner + '</div>';
/** Le message à ajouter au bilan (hist[0] : la séance qui vient de finir), ou rien. */
export function thanksHtml(hist, now = Date.now(), url = DON_URL) {
  const st = load(KEY, {});
  if (st.gave && !st.thanked) { save(KEY, {...st, thanked: true}); return box(esc(t('Merci pour ton soutien ! Il aide Treadtrek à rester gratuit et sans pub.'))); }
  if (!url || st.never || !loyal(hist) || now - (st.at || 0) < THANKS_EVERY_MS) return '';
  const p = pride(hist); if (!p && hist.filter(h => h.done).length < THANKS_AFTER) return '';
  save(KEY, {...st, at: now});
  return box(esc((p ? p + ' ' : '') + t('Treadtrek te plaît ?')) +
    '<div class="row" style="margin-top:8px" id="donask"><button class="pri" id="donyes">' + esc(t('Oui')) + '</button><button id="donmeh">' + esc(t('Bof')) + '</button></div>' +
    '<div id="donup" hidden><p>' + esc(t('Treadtrek est gratuit et sans pub : tu peux soutenir le projet.')) + '</p><div class="row"><a class="btn pri" id="dongo" href="' + esc(url) +
    '" target="_blank" rel="noopener">' + esc(t('Soutenir Treadtrek')) + '</a><button id="donno">' + esc(t('Ne plus afficher')) + '</button></div></div>' +
    '<div id="donfix" hidden><p>' + esc(t('Dis-nous ce qui manque : chaque retour aide à améliorer Treadtrek.')) + '</p><a class="btn" id="doncontact" href="' + (L.lang === 'en' ? 'en/' : '') +
    'contact.html" target="_blank" rel="noopener">' + esc(t('Écrire un message')) + '</a></div>');
}
/** Boutons du message : Oui / Bof, puis Soutenir ou Ne plus afficher. */
export function bindThanks() {
  if (!$('donask')) return;
  const set = o => save(KEY, {...load(KEY, {}), ...o}), show = id => { $('donask').hidden = true; $(id).hidden = false; };
  $('donyes').onclick = () => show('donup');
  $('donmeh').onclick = () => show('donfix');
  $('dongo').onclick = () => set({never: true, gave: true});
  $('donno').onclick = () => { set({never: true}); $('thanks').hidden = true; };
}
