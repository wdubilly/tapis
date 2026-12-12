// Chargement des écrans (fichiers HTML du dossier views).
import { $ } from './dom.js';

const VIEWS = ['run', 'prog', 'media', 'hist', 'dev', 'reg'];
export async function loadViews() {
  await Promise.all(VIEWS.map(async v => {
    const res = await fetch('views/' + v + '.html');
    if (!res.ok) throw new Error('écran ' + v + ' introuvable');
    $('v-' + v).innerHTML = await res.text();
  }));
}
