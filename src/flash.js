// Montrer un instant, puis replier (plein écran épuré) : titre du morceau qui change, nom de la rue, toutes les mesures.
// La classe est posée, puis retirée après `ms` ; un nouvel appel relance le délai.
export const FLASH_MS = 4000;
const timers = new WeakMap();
export function flash(el, ms = FLASH_MS, cls = 'fresh') {
  if (!el) return;
  el.classList.add(cls); clearTimeout(timers.get(el));
  timers.set(el, setTimeout(() => el.classList.remove(cls), ms));
}
