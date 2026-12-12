// Partage de l'appli : feuille de partage du téléphone si elle existe, sinon (ou en cas d'échec) copie du lien.
import { $ } from './dom.js';

const copy = async url => {
  try { await navigator.clipboard.writeText(url); return 'Lien copié : ' + url; } catch { return 'Copie impossible. Le lien : ' + url; }
};
export async function shareApp() {
  const url = location.origin + location.pathname;
  let msg = '';
  try {
    if (!navigator.share) throw new Error('partage non géré');
    await navigator.share({title: 'Mon tapis', text: 'Pilote ton tapis de marche en Bluetooth avec Mon tapis.', url});
  } catch (e) { if (e.name !== 'AbortError') msg = await copy(url); }
  $('shappmsg').textContent = msg;
}
export const bindShare = () => { $('shareapp').onclick = shareApp; };
