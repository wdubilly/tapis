// Merci discret en fin de séance (donationware) : après un parcours terminé, à partir de la 5e séance terminée, au plus une
// fois par mois ; plus jamais après « Soutenir » ou « Ne plus afficher ». Jamais pendant la marche.
import { DON_URL } from './config.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { load, save } from './store.js';

export const THANKS_AFTER = 5, THANKS_EVERY_MS = 30 * 86400e3;
/** Le merci à ajouter au bilan, ou rien ; retenu comme montré (une fois par mois). */
export function thanksHtml(hist, now = Date.now(), url = DON_URL) {
  const st = load('tapis.don', {});
  if (!url || st.never || hist.filter(h => h.done).length < THANKS_AFTER || now - (st.at || 0) < THANKS_EVERY_MS) return '';
  save('tapis.don', {...st, at: now});
  return '<div class="note" id="thanks">' + esc(t('Tu as aimé ta marche ? Treadtrek est gratuit et sans pub : tu peux soutenir le projet.')) +
    '<div class="row" style="margin-top:8px"><a class="btn pri" id="dongo" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(t('Soutenir Treadtrek')) + '</a>' +
    '<button id="donno">' + esc(t('Ne plus afficher')) + '</button></div></div>';
}
/** Boutons du merci : l'un ou l'autre, et il ne revient plus. */
export function bindThanks() {
  if (!$('thanks')) return;
  const never = () => save('tapis.don', {...load('tapis.don', {}), never: true});
  $('dongo').onclick = never;
  $('donno').onclick = () => { never(); $('thanks').hidden = true; };
}
