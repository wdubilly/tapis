// Apparence : trois ambiances au choix (sombre par défaut), mémorisées dans les réglages.
import { $ } from './dom.js';
import { saveSet, set } from './store.js';

export const UIS = {sombre:'#0b0f14', energique:'#fff6ec', nature:'#f4efe2'};
// boutons de l'écran Réglages : absents au tout début (ambiance appliquée avant le chargement des écrans), parfois hors de la page
const picks = () => $('uipick')?.querySelectorAll('button') ?? [];
export function applyUi() {
  const ui = UIS[set.ui] ? set.ui : 'sombre';
  document.documentElement.dataset.ui = ui;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', UIS[ui]);
  picks().forEach(b => b.setAttribute('aria-pressed', b.dataset.ui === ui));
}
export function bindAppearance() {
  $('llang').value = set.lang || '';
  $('llang').onchange = e => { set.lang = e.target.value; saveSet(); location.reload(); };   // tous les textes affichés sont refaits
  picks().forEach(b => { b.onclick = () => { set.ui = b.dataset.ui; saveSet(); applyUi(); }; });
  applyUi();
}
