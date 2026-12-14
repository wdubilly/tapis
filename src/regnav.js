// Réglages : un menu de rubriques (2 cartes : réglages, puis partager / présentation / contact / à propos), chacune résumée d'une ligne, et une page par rubrique (#reglages/profil…) ;
// « ← Réglages » ou le retour arrière du téléphone reviennent au menu.
import { $ } from './dom.js';
import { APP_V } from './config.js';
import { L, t } from './i18n.js';
import { leaveSub, toUrl } from './router.js';
import { set } from './store.js';
import { inSpd, sU } from './units.js';
import { renderHistory, unseen } from './news.js';

export const PAGES = ['profil', 'coach', 'tapis', 'ville', 'langue', 'apparence', 'donnees', 'auteur', 'apropos'];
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
  apropos: () => unseen().length ? t('Nouveautés de la version {v}', {v: APP_V}) : t('Version {v} · mentions légales', {v: APP_V}),
};
// sub : rubrique de l'adresse ; vide ou inconnue → le menu, avec les résumés à jour
export function showReg(sub) {
  const k = PAGES.includes(sub) ? sub : '';
  $('rmenu').hidden = !!k;
  for (const p of PAGES) { $('rp-' + p).hidden = p !== k; if (!k) $('rs-' + p).textContent = SUM[p](); }
  if (k === 'apropos') renderHistory();
  $('rowapropos').classList.toggle('fresh', unseen().length > 0);   // la pastille du menu ☰ mène à cette ligne
}
export function bindRegNav() {
  $('v-reg').onclick = e => {
    const go = e.target.closest?.('[data-rp]'), back = e.target.closest?.('[data-rback]');
    if (go) { toUrl('reg', false, go.dataset.rp); showReg(go.dataset.rp); scrollTo(0, 0); }
    else if (back) { showReg(''); leaveSub('reg'); }
  };
}
