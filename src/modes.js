// L'onglet Marcher, en trois temps : choisir un mode (les tuiles, ou « Reprendre » le dernier parcours), le préciser (la tuile
// choisie seule, les autres effacées), puis partir (l'écran de la séance, « Retour aux parcours » pour revenir).
import { $ } from './dom.js';
import { showView } from './nav.js';
import { LIB, showLib } from './editor.js';
import { renderVilles } from './villes.js';
import { renderSalles } from './salles.js';
import { t } from './i18n.js';
import { toUrl } from './router.js';
import { ctx, load } from './store.js';

/** Les modes ouverts dans la page des parcours, et leur titre ; chacun n'y montre que ses parcours (styles par data-mode). */
export const MODES = {ville: ['Gaming mood', 'Ville en 3D', 'Mes parcours'], rando: ['Natural mood', 'Randonnées', 'Mes randonnées importées'], illus: ['Fitness mood', 'Séances illustrées', 'Séances à essayer']};   // comme les cartes des salles
/** Ouvre un mode : ses parcours prêts à l'emploi, en cartes, avec sa propre adresse (le retour arrière revient aux tuiles). */
export function openMode(m, url = true) {
  const mode = MODES[m] ? m : 'illus';
  if (url) toUrl('prog', false, LIB + '/' + mode);
  showLib(true); $('plib').dataset.mode = mode; $('plibh').innerHTML = t(MODES[mode][0]) + '<small>' + t(MODES[mode][1]) + '</small>'; $('psaved').textContent = t(MODES[mode][2]); renderVilles(); scrollTo(0, 0);
}

/** Le mode choisi prend l'écran : tuiles, accueil et nouveautés s'effacent, « Retour aux moods » apparaît. */
export function focusMode(on) {
  $('phome').classList.toggle('focus', on); $('pmodes').hidden = !on;
}
/** Le parcours de la dernière séance préparée, à reprendre d'un geste ; caché s'il n'existe plus, ou si sa dernière séance est allée au bout. */
export function renderResume() {
  const id = load('tapis.last', ''), p = id !== load('tapis.lastDone', '') && ctx.progs.find(x => x.id === id);
  $('presume').hidden = !p; $('presumen').textContent = p ? p.name : '';
  renderSalles();
}
export function bindModes() {
  $('pmodes').onclick = () => showView('prog');
  $('pback').onclick = () => showView('prog');
  $('presume').onclick = () => { $('psel').value = load('tapis.last', ''); $('psel').onchange(); showView('run'); };
}
