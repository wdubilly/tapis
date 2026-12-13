// L'onglet Marcher, en trois temps : choisir un mode (les tuiles, ou « Reprendre » le dernier parcours), le préciser (la tuile
// choisie seule, les autres effacées), puis partir (l'écran de la séance, « ← Changer de parcours » pour revenir).
import { $ } from './dom.js';
import { showView } from './nav.js';
import { ctx, load } from './store.js';

/** Le mode choisi prend l'écran : tuiles, accueil et nouveautés s'effacent, « ← Changer de mode » apparaît. */
export function focusMode(on) {
  $('phome').classList.toggle('focus', on); $('pmodes').hidden = !on;
}
/** Le parcours de la dernière séance préparée, à reprendre d'un geste ; caché s'il n'existe plus. */
export function renderResume() {
  const p = ctx.progs.find(x => x.id === load('tapis.last', ''));
  $('presume').hidden = !p; $('presumen').textContent = p ? p.name : '';
}
export function bindModes() {
  $('pmodes').onclick = () => showView('prog');
  $('pback').onclick = () => showView('prog');
  $('presume').onclick = () => { $('psel').value = load('tapis.last', ''); $('psel').onchange(); showView('run'); };
}
