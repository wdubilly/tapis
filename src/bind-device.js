// Boutons de l'onglet Tapis : connexion et journal.
import { APP_V } from './config.js';
import { connect, disconnect, startSim } from './connection.js';
import { $ } from './dom.js';
import { browserHelp } from './browser-help.js';
import { download } from './format.js';
import { t } from './i18n.js';
import { flushLog, log, logEl } from './log.js';
import { platform } from './platform.js';
import { ctx, saveSet, set } from './store.js';
import { showView } from './nav.js';
import { adoptLimits } from './limits.js';
import { trySim } from './welcome.js';

export const logText = () => 'Treadtrek · appli ' + APP_V + ' · ' + navigator.userAgent + '\n' + logEl().textContent;
export function bindDevice() {
  $('bconn').onclick = connect; $('bsim').onclick = () => startSim(); $('bmanual').onclick = () => startSim(true); $('bdisc').onclick = disconnect;
  // La pastille d'état du bandeau : déconnecté, un appui lance la connexion ; sinon (connecté, simulateur, reconnexion, ou
  // navigateur sans Bluetooth), il ouvre l'onglet Tapis, qui détaille l'état et propose de se déconnecter ou le simulateur.
  // « Reprendre celles du tapis » (rappel des limites, limits.js) : le bouton est dans la note du protocole, refaite à chaque connexion.
  $('proto').onclick = e => { if (e.target.id !== 'blim') return; adoptLimits(ctx.dev?.ranges); e.target.disabled = true; e.target.textContent = t('Limites reprises ✓'); };
  // sans Bluetooth (navigateur d'un SMS, Safari…) : l'explication et la sortie vers Chrome ou Bluefy, pas une page muette
  $('cbtn').onclick = () => (!navigator.bluetooth ? browserHelp() : !ctx.dev && !ctx.reconnecting ? connect() : showView('dev'));
  $('bshare').onclick = async () => {
    const f = new File([logText()], 'journal-tapis.txt', {type:'text/plain'});
    if (navigator.canShare?.({files:[f]})) { try { await navigator.share({files:[f], title:t('Journal du tapis')}); return; } catch (e) { if (e.name === 'AbortError') return; } }
    download('journal-tapis.txt', logText(), 'text/plain');
  };
  $('bclr').onclick = () => { logEl().textContent = ''; flushLog(); };   // flushLog : la sauvegarde en attente ne le remet pas
  $('bjournal').onclick = () => showView('dev');   // le journal est sur l'écran du tapis
  $('ldebug').checked = !!set.debug; $('ldebug').onchange = e => { set.debug = e.target.checked; saveSet(); flushLog(); };   // désactivé : la copie gardée est effacée
  $('ldiag').checked = set.diag; $('ldiag').onchange = e => { set.diag = e.target.checked; saveSet(); flushLog(); log('Journal détaillé ' + (set.diag ? 'activé' : 'désactivé')); };
  $('bcopy').onclick = async () => { try { await navigator.clipboard.writeText(logText()); $('bcopy').textContent = t('Copié'); } catch { $('bcopy').textContent = t('Échec'); }
    setTimeout(() => $('bcopy').textContent = 'Copier', 1500); };
}
// Navigateur sans Bluetooth (souvent Safari sur iPhone) : un encadré discret, sur l'accueil seulement, avec où ouvrir Treadtrek pour
// connecter son tapis, l'essai sans tapis, et « Compris » qui le range pour de bon. (Le rouge reste pour une vraie erreur.)
export function checkBluetooth() {
  if (navigator.bluetooth || set.btSeen) return;
  const {ios, android} = platform(), el = $('nobt');
  el.hidden = false; el.className = 'card btnote';
  el.innerHTML = '<p><b>' + t('Pas de Bluetooth dans ce navigateur.') + '</b> ' + (ios ? t('Sur iPhone, ouvre Treadtrek dans l\'appli gratuite Bluefy pour connecter ton tapis.')
    : android ? t('Ouvre Treadtrek dans Chrome pour connecter ton tapis.') : t('Ouvre Treadtrek dans Chrome ou Edge pour connecter ton tapis.')) + ' ' + t('Tu peux aussi essayer sans tapis.') +
    '</p><div class="row"><button class="pri" id="nbsim">' + t('Essayer sans tapis') + '</button><button id="nbok">' + t('Compris') + '</button></div>';
  el.onclick = e => { if (e.target.id === 'nbsim') trySim(); else if (e.target.id === 'nbok') { set.btSeen = true; saveSet(); el.hidden = true; } };
}
