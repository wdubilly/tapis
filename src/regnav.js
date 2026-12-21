// Réglages : un menu de rubriques (2 cartes : réglages, puis partager / présentation / contact / à propos), chacune résumée d'une ligne, et une page par rubrique (#reglages/profil…) ;
// « Réglages » (‹) ou le retour arrière du téléphone reviennent au menu.
import { avatarPage } from './bind-avatar.js';
import { $ } from './dom.js';
import { APP_V } from './config.js';
import { L, t } from './i18n.js';
import { leaveSub, toUrl } from './router.js';
import { set } from './store.js';
import { inSpd, sU } from './units.js';
import { renderHistory, unseen } from './news.js';

export const PAGES = ['profil', 'coach', 'tapis', 'ville', 'langue', 'apparence', 'donnees', 'auteur', 'sobre', 'apropos'];
const UIN = {energique:'Énergique', nature:'Nature'};
const QUA = {performance:'Image légère', qualite:'Belle image'};
const num = n => n.toLocaleString(L.loc);
const SUM = {
  profil: () => [set.name, set.age > 0 && t('{n} ans', {n: set.age}), set.weight > 0 && t('{n} kg', {n: set.weight}),
    !(set.age > 0 && set.sex && set.height > 0) && t('à compléter')].filter(Boolean).join(' · '),
  coach: () => t(set.voice ? 'Coach vocal activé' : 'Coach vocal coupé') + ' · ' + (set.cd > 0 ? t('départ dans {n} s', {n: set.cd}) : t('départ immédiat')),
  tapis: () => t('{a} à {b} {u} · pente {i} % max', {a: num(inSpd(set.smin)), b: num(inSpd(set.smax)), u: sU(), i: set.imax}),
  ville: () => [t(QUA[set.cityQ] || 'Image équilibrée'), set.cityW === 'pluie' && t('pluie')].filter(Boolean).join(' · '),
  langue: () => (L.lang === 'en' ? 'English' : 'Français') + ' · ' + sU(),
  apparence: () => t(UIN[set.ui] || 'Sombre'),
  donnees: () => set.lastBackup ? t('Dernier export :') + ' ' + new Date(set.lastBackup).toLocaleDateString(L.loc) : t('Jamais exporté'),
  auteur: () => t('Une appli née d\'une passion'),
  sobre: () => t('Moins de 200 Ko, sans traceur'),
  apropos: () => unseen().length ? t('Nouveautés de la version {v}', {v: APP_V}) : t('Version {v} · mentions légales', {v: APP_V}),
};
/** Les thèmes du menu Réglages qui ouvrent une liste (« Moi » ouvre directement le profil). */
export const GROUPS = ['marche', 'appli', 'treadtrek'];
// sub : rubrique de l'adresse (une page, ou « g-<thème> ») ; vide ou inconnue → le menu des thèmes, avec les résumés à jour
export function showReg(sub) {
  const k = PAGES.includes(sub) ? sub : '', g = sub?.startsWith?.('g-') && GROUPS.includes(sub.slice(2)) ? sub.slice(2) : '';
  $('rmenu').hidden = !!k; $('rthemes').hidden = !!(k || g);
  for (const x of GROUPS) $('rg-' + x).hidden = x !== g;
  for (const p of PAGES) { $('rp-' + p).hidden = p !== k; if (!k) $('rs-' + p).textContent = SUM[p](); }
  if (k === 'apropos') renderHistory();
  avatarPage(k === 'profil');   // l'aperçu de mon avatar ne tourne que sur sa page
  // la pastille du menu Réglages mène au thème Treadtrek, puis à la ligne À propos
  const fresh = unseen().length > 0; $('rowapropos').classList.toggle('fresh', fresh); $('rowtreadtrek').classList.toggle('fresh', fresh);
}
export function bindRegNav() {
  $('v-reg').onclick = e => {
    const go = e.target.closest?.('[data-rp]'), grp = e.target.closest?.('[data-rg]'), back = e.target.closest?.('[data-rback]');
    const sub = go ? go.dataset.rp : grp ? 'g-' + grp.dataset.rg : null;
    if (sub) { toUrl('reg', false, sub); showReg(sub); scrollTo(0, 0); }
    else if (back) { showReg(''); leaveSub('reg'); }
  };
}
