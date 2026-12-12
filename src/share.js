// Partage de l'appli : feuille de partage du téléphone si elle existe, sinon copie du lien.
import { $ } from './dom.js';

export async function shareApp() {
  const url = location.origin + location.pathname;
  let msg = '';
  if (navigator.share) {
    try { await navigator.share({title: 'Mon tapis', text: 'Pilote ton tapis de marche en Bluetooth avec Mon tapis.', url}); } catch { /* partage annulé */ }
  } else {
    try { await navigator.clipboard.writeText(url); msg = 'Lien copié : ' + url; } catch { msg = 'Copie impossible. Le lien : ' + url; }
  }
  $('shmsg').textContent = msg;
}
export const bindShare = () => { $('bshare').onclick = shareApp; };
