// Journal Bluetooth. Gardé entre deux ouvertures de l'appli (60 000 derniers caractères) seulement tant que le mode débogage ou le
// journal détaillé est activé, pour pouvoir l'envoyer après coup ; sinon il ne vit que le temps de l'ouverture. Gardé, il est
// enregistré peu après chaque ligne, et tout de suite quand l'appli passe en arrière-plan ou se ferme (sinon la fin se perdait) ; une
// ligne répétée (les trames du tapis, souvent identiques) est comptée au lieu d'être recopiée, pour que la place serve à toute la séance.
import { APP_V } from './config.js';
import { $ } from './dom.js';
import { load, set } from './store.js';

/** Le journal se garde-t-il d'une ouverture à l'autre ? */
export const keeps = () => !!(set.debug || set.diag);

const KEY = 'tapis.log.v1';
/** Si la mémoire du navigateur est pleine : le journal est raccourci à cette fin, plutôt que perdu. */
export const SHORT = 20000;
let logT = null, last = '', rep = 0;
export const logEl = () => $('log');
/** Enregistre le journal maintenant (arrière-plan, fermeture). */
export function flushLog() {
  clearTimeout(logT); const txt = logEl().textContent;
  if (!keeps()) { localStorage.removeItem(KEY); return; }   // ni débogage ni journal détaillé : rien de gardé
  try { localStorage.setItem(KEY, JSON.stringify(txt)); } catch { try { localStorage.setItem(KEY, JSON.stringify(txt.slice(-SHORT))); } catch {} }
}
export const initLog = () => {
  logEl().textContent = keeps() ? load(KEY, '') : ''; last = ''; rep = 0; logT = null; if (!keeps()) localStorage.removeItem(KEY);
  log('— Appli ouverte, version', APP_V, '—');   // on voit où commence chaque ouverture
  addEventListener('pagehide', flushLog);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushLog(); });
};
export const log = (...a) => {
  const el = logEl(), msg = a.join(' ');
  let t = el.textContent;
  if (msg === last) { rep++; t = t.slice(0, t.lastIndexOf('\n', t.length - 2) + 1); } else { last = msg; rep = 0; }
  t += new Date().toLocaleTimeString('fr-FR') + '  ' + msg + (rep ? ' (×' + (rep + 1) + ')' : '') + '\n';
  if (t.length > 80000) t = t.slice(t.indexOf('\n', t.length - 60000) + 1);
  el.textContent = t; el.scrollTop = el.scrollHeight;
  clearTimeout(logT); logT = setTimeout(flushLog, 800);
};
export const dlog = (...a) => { if (set.diag) log(...a); };   // journal détaillé seulement
