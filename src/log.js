// Journal Bluetooth, gardé entre deux ouvertures de l'appli (60 000 derniers caractères), pour pouvoir l'envoyer après coup.
import { $ } from './dom.js';
import { load, save, set } from './store.js';

let logT = null;
export const logEl = () => $('log');
export const initLog = () => { logEl().textContent = load('tapis.log.v1', ''); };
export const log = (...a) => {
  const el = logEl();
  let t = el.textContent + new Date().toLocaleTimeString('fr-FR') + '  ' + a.join(' ') + '\n';
  if (t.length > 80000) t = t.slice(t.indexOf('\n', t.length - 60000) + 1);
  el.textContent = t; el.scrollTop = el.scrollHeight;
  clearTimeout(logT); logT = setTimeout(() => save('tapis.log.v1', el.textContent), 800);
};
export const dlog = (...a) => { if (set.diag) log(...a); };   // journal détaillé seulement
