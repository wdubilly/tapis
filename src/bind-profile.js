// Profil, calories, limites de sécurité et zones cardio.
import { avatarWalk } from './avatar.js';
import { Ct } from './cityview.js';
import { t } from './i18n.js';
import { renderWelcome } from './welcome.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { saveSet, set } from './store.js';
import { ZONES, hrMax, zoneRange } from './zone.js';
import { inSpd, sU, toKmh } from './units.js';
import { gait, paceAll } from './gait.js';
import { fillSelect } from './display.js';
import { chips } from './chips.js';

export const kcalNote = () => { $('kcalnote').textContent = (set.kcalM === 'cardio'
  ? t('Avec une fréquence cardiaque, formule de Keytel (sexe, âge, poids requis) ; sinon formule de marche. Elle surestime souvent la marche lente.')
  : t('Formule de marche de l\'ACSM : vitesse, pente, poids + lest. Calories actives, sans celles du repos. La plus fiable pour la marche. Le tapis ou une montre affichent souvent plus, parfois le double : ils comptent aussi le repos, un poids par défaut ou leur propre formule.')) +
  ' ' + t('FC max') + ' ' + (set.hrmax > 0 ? t('saisie') : hrMax() ? t('estimée à {v} (208 − 0,7 × âge)', {v: hrMax()}) : t('inconnue : renseigne ton âge')) + '. ' + t('Ce sont des estimations.'); };
// l'allure et ce qu'elle change ; à la course, un tapis trop lent la limite (vitesse maximale des réglages, ou lue sur le tapis)
function gaitNote() {
  const g = gait();
  $('lgaitn').textContent = (g === 'run' ? t('Les séances, parcours et villes passent à des allures de footing (environ 7 à 11 km/h).') : g === 'mix' ? t('Les moments soutenus se courent, les autres se marchent : idéal pour débuter la course.') : t('Les séances, parcours et villes sont à des allures de marche (3 à 6 km/h).')) +
    (g !== 'walk' && set.smax < 8 ? ' ' + t('Ton tapis va jusqu\'à {v} : les allures de course seront limitées à cette vitesse.', {v: inSpd(set.smax) + ' ' + sU()}) : '');
}
// marche ou course (gait.js), en pastilles dans Moi › Profil et dans la carte du bonjour (Marcher) : le même réglage, tous les parcours
// de marche passent à la nouvelle allure. À l'accueil, seulement tant qu'aucun choix n'a été fait : il reste ensuite dans le profil
function showGait() {
  const P = [['walk', t('Je marche')], ['run', t('Je cours')], ['mix', t('Se mettre à la course')]];
  for (const id of ['lgait', 'pgait']) { chips(id, P, gait()); $(id).onchange = e => { set.gait = e.target.value; saveSet(); paceAll(); fillSelect(); showGait(); }; }
  renderWelcome(); gaitNote();   // l'accueil décide s'il montre encore les pastilles
}
export function fillZones() {
  const opt = (v, txt, dis) => '<option value="' + v + '"' + (dis ? ' disabled' : '') + '>' + esc(txt) + '</option>';
  $('zsel').innerHTML = opt('', t('Libre (pas de régulation)')) + Object.entries(ZONES).map(([k, z]) => { const r = zoneRange(k);
    return opt(k, t(z[2]) + (r ? ' · ' + r[0] + '–' + r[1] : ' ' + t('(renseigne ton âge)')), !r); }).join('') +
    opt('perso', t('Zone perso') + (zoneRange('perso') ? ' · ' + set.zlo + '–' + set.zhi : ' ' + t('(à régler dans Réglages › Profil)')), !zoneRange('perso'));
  if (!zoneRange(set.zone)) set.zone = '';
  $('zsel').value = set.zone;
}
export function bindProfile() {
  $('lsmin').value = inSpd(set.smin); $('lsmax').value = inSpd(set.smax); $('limax').value = set.imax; $('lbeep').checked = set.beep; $('lcd').value = set.cd;
  $('lsmin').onchange = e => { set.smin = Math.max(0.5, toKmh(+e.target.value) || 1); e.target.value = inSpd(set.smin); saveSet(); };
  $('lsmax').onchange = e => { set.smax = Math.max(set.smin, toKmh(+e.target.value) || 12); e.target.value = inSpd(set.smax); saveSet(); };
  $('limax').onchange = e => { set.imax = Math.max(0, +e.target.value || 0); e.target.value = set.imax; saveSet(); };
  $('lcd').onchange = e => { set.cd = Math.min(10, Math.max(0, Math.round(+e.target.value) || 0)); e.target.value = set.cd; saveSet(); };
  $('lbeep').onchange = e => { set.beep = e.target.checked; saveSet(); };
  $('pload').value = set.load || '';
  $('pload').placeholder = '0';
  $('pload').onchange = e => { set.load = Math.min(60, Math.max(0, Math.round((+String(e.target.value).replace(',', '.') || 0) * 2) / 2)); e.target.value = set.load || ''; saveSet(); };
  $('lvdep').value = set.vdep ? inSpd(set.vdep) : '';
  $('lvdep').onchange = e => { const v = toKmh(+String(e.target.value).replace(',', '.'));
    set.vdep = v > 0 ? Math.round(Math.min(set.smax, Math.max(set.smin, v)) * 10) / 10 : ''; e.target.value = set.vdep ? inSpd(set.vdep) : ''; saveSet(); };
  $('lweight').value = set.weight;
  $('lweight').onchange = e => { set.weight = Math.min(250, Math.max(30, +e.target.value || 70)); e.target.value = set.weight; saveSet(); };
  $('lname').value = set.name; $('lname').onchange = e => { set.name = e.target.value.trim().slice(0, 24); e.target.value = set.name; saveSet(); renderWelcome(); };
  $('lsex').value = set.sex; $('lage').value = set.age; $('lheight').value = set.height;
  showGait();
  $('lsex').onchange = e => { set.sex = e.target.value; saveSet(); kcalNote(); renderWelcome(); Ct.walk?.view(set.cityV, set.sex, avatarWalk()); };   // le personnage « auto » suit le sexe du profil
  $('lage').onchange = e => { const v = Math.round(+e.target.value); set.age = v >= 12 && v <= 100 ? v : ''; e.target.value = set.age; saveSet(); fillZones(); kcalNote(); renderWelcome(); };
  $('zsel').onchange = e => { set.zone = e.target.value; saveSet(); };
  $('lkcal').value = set.kcalM; $('lkcal').onchange = e => { set.kcalM = e.target.value; saveSet(); kcalNote(); };
  $('lhrmax').value = set.hrmax; $('lzlo').value = set.zlo; $('lzhi').value = set.zhi;
  $('lhrmax').onchange = e => { const v = Math.round(+e.target.value); set.hrmax = v >= 120 && v <= 230 ? v : ''; e.target.value = set.hrmax; saveSet(); fillZones(); kcalNote(); };
  for (const [id, f] of [['lzlo', 'zlo'], ['lzhi', 'zhi']]) $(id).onchange = e => { const v = Math.round(+e.target.value); set[f] = v >= 60 && v <= 230 ? v : ''; e.target.value = set[f]; saveSet(); fillZones(); };
  $('lheight').onchange = e => { const v = Math.round(+e.target.value); set.height = v >= 120 && v <= 230 ? v : ''; e.target.value = set.height; saveSet(); renderWelcome(); };
}
