// Chargement des écrans (fichiers HTML du dossier views).
import { $, parked } from './dom.js';
import { t, trHtml } from './i18n.js';
import { unitHtml } from './units.js';

const VIEWS = ['run', 'prog', 'media', 'hist', 'dev', 'reg'];
export async function loadViews() {
  await Promise.all(VIEWS.map(async v => {
    const res = await fetch('views/' + v + '.html');
    if (!res.ok) throw new Error(t('écran {v} introuvable', {v}));
    $('v-' + v).innerHTML = unitHtml(trHtml(await res.text()));   // écran traduit (et en miles si choisi) avant d'entrer dans la page
  }));
}
// Écrans non affichés retirés de la page (moins d'éléments à afficher et à mesurer), une fois tout branché ;
// chacun y revient à sa première ouverture et y reste (une vidéo ou une musique retirée de la page s'arrêterait).
export function parkViews() { for (const v of VIEWS) { const s = $('v-' + v); parked.add(s); s.remove(); } }
export function unparkView(v) { const s = $('v-' + v); if (parked.delete(s)) document.querySelector('main').append(s); }
