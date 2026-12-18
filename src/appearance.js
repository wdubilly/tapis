// Apparence : trois ambiances au choix (énergique, claire, par défaut), mémorisées dans les réglages.
import { $ } from './dom.js';
import { APP_DATE, APP_V, DON_URL } from './config.js';
import { L, t } from './i18n.js';
import { saveSet, set } from './store.js';

export const UIS = {sombre:'#0b0f14', energique:'#fff6ec', nature:'#f4efe2'};
// boutons de l'écran Réglages : absents au tout début (ambiance appliquée avant le chargement des écrans), parfois hors de la page
const picks = () => $('uipick')?.querySelectorAll('button') ?? [];
export function applyUi() {
  const ui = UIS[set.ui] ? set.ui : 'energique';
  document.documentElement.dataset.ui = ui;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', UIS[ui]);
  picks().forEach(b => b.setAttribute('aria-pressed', b.dataset.ui === ui));
}
/** « Soutenir Treadtrek » : visible seulement si une page de dons est configurée (DON_URL). */
export const showDonate = (url = DON_URL) => { $('lkdon').hidden = !url; $('lkdon').href = url || '#'; };
export function bindAppearance() {
  // liens de la carte Aide : pages du site dans la langue de l'appli
  const en = L.lang === 'en' ? 'en/' : ''; $('lkpres').href = (en || './') + '?site'; $('lksobre').href = (en || './') + '?site#sobre'; $('lkcontact').href = en + 'contact.html'; $('lklegal').href = en + 'legal.html';
  showDonate();
  $('appver').textContent = t('Treadtrek version {v} du {d}', {v: APP_V, d: new Date(APP_DATE + 'T12:00').toLocaleDateString(L.loc, {day:'numeric', month:'long', year:'numeric'})});
  $('llang').value = set.lang || '';
  $('lunits').value = set.units || '';
  $('lunits').onchange = e => { set.units = e.target.value; saveSet(); location.reload(); };   // vitesses et distances refaites en km ou en miles
  $('llang').onchange = e => { set.lang = e.target.value; set.voiceName = ''; saveSet(); location.reload(); };   // tous les textes sont refaits ; voix de la nouvelle langue
  picks().forEach(b => { b.onclick = () => { set.ui = b.dataset.ui; saveSet(); applyUi(); }; });
  applyUi();
}
