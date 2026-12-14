// Message bref qui ne bloque rien (« « KT » connecté, prêt. ») : il s'efface seul ; annoncé aux lecteurs d'écran (role status).
import { $ } from './dom.js';

let timer = null;
export function toast(msg, ms = 2500) {
  const el = $('toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, ms);
}
