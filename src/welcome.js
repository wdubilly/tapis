// Accueil de l'écran Séance : bonjour à son prénom, encouragement, rappel tant que le profil est incomplet.
import { $ } from './dom.js';
import { esc } from './format.js';
import { weekStart } from './history.js';
import { ctx, set } from './store.js';

const FIELDS = [['name', 'prénom'], ['age', 'âge'], ['sex', 'sexe'], ['height', 'taille']];
export const greeting = h => (h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir') + (set.name ? ' ' + set.name : '');
export const missing = () => FIELDS.filter(([k]) => !set[k]).map(([, l]) => l);
const cheer = n => n ? n + (n > 1 ? ' séances' : ' séance') + ' cette semaine, continue comme ça !' : 'Une petite marche pour lancer la semaine ?';

export function renderWelcome(now = new Date()) {
  const n = ctx.hist.filter(r => r.at >= weekStart(now.getTime())).length, miss = missing();
  $('welcome').innerHTML = '<b class="big">' + esc(greeting(now.getHours())) + '</b><div class="mute">' + cheer(n) + '</div>' +
    (miss.length ? '<div class="note">Complète ton profil (' + miss.join(', ') + ') pour des calories justes et un accueil à ton nom. <button id="wprof" class="pri">Compléter</button></div>' : '');
  $('welcome').onclick = e => { if (e.target.id === 'wprof') $('bset').onclick(); };
}
