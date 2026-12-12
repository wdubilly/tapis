// Accueil de l'écran Séance : bonjour à son prénom, encouragement, rappel tant que le profil est incomplet.
import { $ } from './dom.js';
import { esc } from './format.js';
import { weekStart } from './history.js';
import { t } from './i18n.js';
import { ctx, set } from './store.js';
import { showView } from './nav.js';

const FIELDS = [['name', 'prénom'], ['age', 'âge'], ['sex', 'sexe'], ['height', 'taille']];   // libellés traduits à l'affichage
export const greeting = h => t(h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir') + (set.name ? ' ' + set.name : '');
export const missing = () => FIELDS.filter(([k]) => !set[k]).map(([, l]) => l);
const cheer = n => !n ? t('Une petite marche pour lancer la semaine ?') : n > 1 ? t('{n} séances cette semaine, continue comme ça !', {n}) : t('1 séance cette semaine, continue comme ça !');

export function renderWelcome(now = new Date()) {
  const n = ctx.hist.filter(r => r.at >= weekStart(now.getTime())).length, miss = missing();
  $('welcome').innerHTML = '<b class="big">' + esc(greeting(now.getHours())) + '</b><div class="mute">' + cheer(n) + '</div>' +
    (miss.length ? '<div class="note">' + t('Complète ton profil ({champs}) pour des calories justes.', {champs: miss.map(m => t(m)).join(', ')}) + ' <button id="wprof" class="pri">' + t('Compléter') + '</button></div>' : '');
  $('welcome').onclick = e => { if (e.target.id === 'wprof') showView('reg', false, 'profil'); };   // directement la page Profil des réglages
}
