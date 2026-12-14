// Partage de l'appli (bouton Partager de la barre du bas) : feuille de partage du téléphone si elle existe, sinon (ou en cas d'échec) copie du lien.
import { $ } from './dom.js';
import { ask } from './dialog.js';
import { t } from './i18n.js';

const copy = async url => {
  try { await navigator.clipboard.writeText(url); return t('Lien copié :') + ' ' + url; } catch { return t('Copie impossible. Le lien :') + ' ' + url; }
};
export async function shareApp() {
  const url = location.origin + location.pathname.replace(/[^/]*$/, '');   // la présentation (racine du site), pas l'appli
  let msg = '';
  try {
    if (!navigator.share) throw new Error('partage non géré');
    await navigator.share({title: 'Treadtrek', text: t('Ton tapis de marche devient une balade : ville en 3D, randonnée sur carte, séances guidées. Treadtrek, gratuit.'), url});
  } catch (e) { if (e.name !== 'AbortError') msg = await copy(url); }
  if (msg) await ask(msg, 'OK', '');   // lien copié (ou à copier) : dit dans une fenêtre ; partagé ou annulé : rien
}
export const bindShare = () => { $('shareapp').onclick = shareApp; };
