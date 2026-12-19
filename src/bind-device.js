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
export function checkBluetooth() {
  if (!navigator.bluetooth) {
    $('nobt').hidden = false;
    const {ios, android} = platform();
    $('nobt').textContent = ios
      ? t('Safari ne gère pas le Bluetooth web. Sur iPhone, ouvre cette page dans l\'appli gratuite Bluefy. Le simulateur fonctionne quand même.')
      : android ? t('Sur Android, ouvre cette page dans Chrome (pas dans une appli intégrée ni un autre navigateur). Le simulateur fonctionne quand même.')
      : t('Ce navigateur ne gère pas le Bluetooth web. Utilise Chrome ou Edge (Android, Windows, Mac), sur une adresse en https. Le simulateur fonctionne quand même.');
  }
}
