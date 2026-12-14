// Navigateur sans Bluetooth web (celui qui s'ouvre depuis un SMS, une messagerie ou un réseau social, Safari, Firefox…) :
// une fenêtre qui l'explique et propose d'en sortir : rouvrir la page dans Chrome (Android), copier le lien (iPhone : Bluefy).
import { ask } from './dialog.js';
import { t } from './i18n.js';
import { platform } from './platform.js';

/** La même page ouverte dans Chrome, depuis un autre navigateur d'Android (lien « intent »). */
export const chromeLink = (loc = location) => 'intent://' + loc.host + loc.pathname + loc.search + '#Intent;scheme=https;package=com.android.chrome;end';
/** Une erreur de connexion qui vient du navigateur (Bluetooth absent ou bloqué), pas du tapis. */
export const browserFault = e => e.name === 'NotSupportedError' || e.name === 'SecurityError' || /not available|globally disabled|not supported|not implemented/i.test(e.message || '');

export async function browserHelp() {
  const {ios, android} = platform(), url = location.origin + location.pathname + (location.search || '');
  if (android) {
    if (await ask(t('Ce navigateur ne permet pas le Bluetooth (c\'est souvent celui qui s\'ouvre depuis un SMS ou une autre appli). Ouvre Treadtrek dans Chrome pour connecter ton tapis.'), t('Ouvrir dans Chrome'), t('Plus tard'))) location.href = chromeLink();
    return;
  }
  const say = ios ? t('Sur iPhone, Safari et les autres navigateurs ne gèrent pas le Bluetooth. Installe l\'appli gratuite Bluefy (App Store), puis ouvre-y ce lien.')
    : t('Ce navigateur ne gère pas le Bluetooth. Ouvre ce lien dans Chrome ou Edge pour connecter ton tapis.');
  if (!await ask(say, t('Copier le lien'), t('Plus tard'))) return;
  try { await navigator.clipboard.writeText(url); await ask(t('Lien copié : {u}', {u: url}), 'OK', ''); }
  catch { await ask(t('Le lien à ouvrir : {u}', {u: url}), 'OK', ''); }
}
