// Options du lecteur, communes à tous les modes (tiroir ⚙ qui se déploie et se rétracte) : mesures affichées ; et, pour la ville en 3D,
// qualité de l'image, lumière et pluie, aussi dans Réglages › Ville en 3D (les deux restent d'accord). Une ville déjà ouverte est rechargée avec ses nouveaux réglages.
// Les sons de la ville, synthétisés, ont été retirés : un souffle de bruit gâchait plus qu'il n'apportait.
import { avatarWalk } from './avatar.js';
import { Ct } from './cityview.js';
import { ui } from './display.js';
import { bindOpts, renderOpts } from './hudopts.js';
import { $ } from './dom.js';
import { saveSet, set } from './store.js';

const FIELDS = {cityQ: ['cvq', 'rcq'], cityL: ['cvl', 'rcl'], cityW: ['cvw', 'rcw']};
export function bindCity() {
  for (const [k, ids] of Object.entries(FIELDS)) for (const id of ids) {
    $(id).value = set[k];
    $(id).onchange = e => { set[k] = e.target.value; for (const other of ids) $(other).value = set[k]; saveSet(); Ct.reload(); };
  }
  // avec qui on marche : seul (à hauteur d'yeux), un personnage « selon le profil », drwil, Ley, le chien ou mon avatar ; change sans recharger la ville
  if (!['moi', 'auto', 'drwil', 'ley', 'chien', 'avatar'].includes(set.cityV)) set.cityV = 'auto';   // l'ancien choix « perso » : un personnage selon le profil
  for (const id of ['cvv', 'rcv']) {
    $(id).value = set.cityV;
    $(id).onchange = e => { set.cityV = e.target.value; $('cvv').value = $('rcv').value = set.cityV; saveSet(); Ct.walk?.view(set.cityV, set.sex, avatarWalk()); };
  }
  bindOpts(ui);
  // le focus suit le panneau : son premier réglage à l'ouverture, le bouton ⚙ à la fermeture (RGAA 7.1, 12.8)
  const panel = on => { if (on) renderOpts(); $('cpcity').hidden = !Ct.p; $('cpanel').hidden = !on; $('cset').setAttribute('aria-expanded', String(on)); $(on ? 'cpx' : 'cset').focus(); };
  $('cset').onclick = () => panel($('cpanel').hidden);
  $('cpx').onclick = () => panel(false);
}
