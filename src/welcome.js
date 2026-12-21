// Accueil de l'écran Séance : bonjour à son prénom, encouragement ; à la toute première visite (ni séance, ni tapis connecté), le choix :
// connecter son tapis ou essayer sans tapis ; après la première séance seulement, l'invitation au profil et à l'avatar.
import { $ } from './dom.js';
import { esc } from './format.js';
import { weekStart } from './history.js';
import { t } from './i18n.js';
import { startSim } from './connection.js';
import { ctx, saveSet, set } from './store.js';
import { showView } from './nav.js';

const FIELDS = [['name', 'prénom'], ['age', 'âge'], ['sex', 'sexe'], ['height', 'taille']];   // libellés traduits à l'affichage
export const greeting = h => t(h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir') + (set.name ? ' ' + set.name : '');
export const missing = () => FIELDS.filter(([k]) => !set[k]).map(([, l]) => l);
const cheer = n => !n ? t('Une petite marche pour lancer la semaine ?') : n > 1 ? t('{n} séances cette semaine, continue comme ça !', {n}) : t('1 séance cette semaine, continue comme ça !');

/** Première visite : personne n'a encore marché ni connecté de tapis, et n'a pas dit « plus tard ». */
export const firstVisit = () => !set.welcomed && !ctx.dev && !ctx.hist.length;
const FIRST = () => '<div class="note" id="wfirst"><b>' + t('Première visite ?') + '</b> ' + t('Connecte ton tapis pour marcher, ou essaie tout de suite avec le simulateur : rien à brancher.') +
  ' <div class="row"><button id="wconn" class="pri">' + t('Connecter mon tapis') + '</button><button id="wsim">' + t('Essayer sans tapis') + '</button><button id="wman">' + t('Mon tapis n\'a pas de Bluetooth') + '</button><button id="wlater">' + t('Plus tard') + '</button></div></div>';
// l'avatar (Moi › Profil) se fait sur la même page que le profil : une seule invitation pour les deux, tant que l'un manque
const noAvatar = () => !set.avatar && !set.avatarLater;
const invite = miss => !miss.length && !noAvatar() ? '' : '<div class="note">' + (miss.length && noAvatar() ?
  t('Complète ton profil ({champs}) pour des calories justes, et fais ton avatar : il marchera avec toi dans les villes en 3D.', {champs: miss.map(m => t(m)).join(', ')}) :
  miss.length ? t('Complète ton profil ({champs}) pour des calories justes.', {champs: miss.map(m => t(m)).join(', ')}) : t('Fais ton avatar : il marchera avec toi dans les villes en 3D.')) +
  ' <button id="wprof" class="pri">' + t(miss.length ? 'Compléter' : 'Faire mon avatar') + '</button>' + (noAvatar() ? ' <button id="wavl">' + t('Plus tard') + '</button>' : '') + '</div>';
const seen = () => { set.welcomed = true; saveSet(); renderWelcome(); };
/** Essayer sans tapis : le simulateur, puis une première séance prête à démarrer (le Sentier forestier, illustré et sans grosse pente). */
export async function trySim() {
  await startSim(); seen();
  if (ctx.progs.some(p => p.id === FIRST_RUN)) { $('psel').value = FIRST_RUN; $('psel').onchange?.(); }
  showView('run');
}
const FIRST_RUN = 'c1';

export function renderWelcome(now = new Date()) {
  const n = ctx.hist.filter(r => r.at >= weekStart(now.getTime())).length, miss = missing();
  $('welcome').innerHTML = '<b class="big">' + esc(greeting(now.getHours())) + '</b><div class="mute">' + cheer(n) + '</div>' +
    (firstVisit() ? FIRST() : '') + (ctx.hist.length ? invite(miss) : '');
  // marche ou course : à l'accueil après la première séance, tant qu'aucun choix n'est fait (ensuite dans Moi › Profil)
  $('pgait').hidden = set.gait != null || !ctx.hist.length;
  $('welcome').onclick = async e => {
    const id = e.target.id;
    if (id === 'wprof') showView('reg', false, 'profil');   // directement la page Profil des réglages
    else if (id === 'wconn') $('cbtn').onclick();   // comme la pastille du bandeau : connexion, ou explication si le navigateur n'a pas de Bluetooth
    else if (id === 'wsim') await trySim();
    else if (id === 'wman') { await startSim(true); seen(); }
    else if (id === 'wlater') seen();
    else if (id === 'wavl') { set.avatarLater = true; saveSet(); renderWelcome(); }
  };
}
