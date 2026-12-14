// Liste de vidéos d'un parcours : la première (p.video), puis celles ajoutées à la suite (p.vmore), lues l'une après l'autre.
// La même vidéo peut y figurer plusieurs fois (pour la revoir) ; une vidéo supprimée des médias disparaît de la liste.
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { ctx, saveProgs } from './store.js';

const videos = () => ctx.media.filter(m => m.type !== 'audio');
export const vlist = p => p?.video ? [p.video, ...(p.vmore || [])].filter(id => videos().some(m => m.id === id)) : [];
/** Sous « Vidéo du parcours » : les vidéos à la suite, et le choix d'en ajouter une. */
export function renderVmore(p) {
  const list = vlist(p); $('vmorebox').hidden = !list.length; if (!list.length) return;
  const name = id => esc(videos().find(m => m.id === id).name);
  $('vmore').innerHTML = list.slice(1).map((id, i) => '<span class="vchip">' + (i + 2) + '. ' + name(id) + '<button data-vrm="' + i + '" aria-label="' + esc(t('Retirer')) + '">✕</button></span>').join('');
  $('vadd').innerHTML = '<option value="">' + esc(t('+ Ajouter une vidéo à la suite')) + '</option>' + videos().map(m => '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>').join('');
}
/** `cur` : le parcours choisi ; `done` : à rappeler après un changement (affichage et lecteur). */
export function bindVmore(cur, done) {
  $('vadd').onchange = e => { const p = cur(), id = e.target.value; if (!p || !id) return; p.vmore = [...vlist(p).slice(1), id]; saveProgs(); done(p); };
  $('vmore').onclick = e => { const b = e.target.closest('button[data-vrm]'), p = cur(); if (!b || !p) return;
    p.vmore = vlist(p).slice(1).filter((_, i) => i !== +b.dataset.vrm); saveProgs(); done(p); };
}
