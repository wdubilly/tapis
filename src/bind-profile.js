// Profil, calories, limites de sécurité et zones cardio.
import { renderWelcome } from './welcome.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { saveSet, set } from './store.js';
import { ZONES, hrMax, zoneRange } from './zone.js';
import { inSpd, toKmh } from './units.js';

export const kcalNote = () => { $('kcalnote').textContent = (set.kcalM === 'cardio'
  ? 'Avec une fréquence cardiaque, formule de Keytel (sexe, âge, poids requis) ; sinon formule de marche. Elle surestime souvent la marche lente.'
  : 'Formule de marche de l\'ACSM : vitesse, pente, poids + lest, avec ton métabolisme de repos (Mifflin-St Jeor) si le profil est complet. La plus fiable pour la marche.') +
  ' FC max ' + (set.hrmax > 0 ? 'saisie' : hrMax() ? 'estimée à ' + hrMax() + ' (208 − 0,7 × âge)' : 'inconnue : renseigne ton âge') + '. Ce sont des estimations.'; };
export function fillZones() {
  const opt = (v, t, dis) => '<option value="' + v + '"' + (dis ? ' disabled' : '') + '>' + esc(t) + '</option>';
  $('zsel').innerHTML = opt('', 'Libre (pas de régulation)') + Object.entries(ZONES).map(([k, z]) => { const r = zoneRange(k);
    return opt(k, z[2] + (r ? ' · ' + r[0] + '–' + r[1] : ' (renseigne ton âge)'), !r); }).join('') +
    opt('perso', 'Zone perso' + (zoneRange('perso') ? ' · ' + set.zlo + '–' + set.zhi : ' (à régler dans ⚙)'), !zoneRange('perso'));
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
  $('lweight').value = set.weight;
  $('lweight').onchange = e => { set.weight = Math.min(250, Math.max(30, +e.target.value || 70)); e.target.value = set.weight; saveSet(); };
  $('lname').value = set.name; $('lname').onchange = e => { set.name = e.target.value.trim().slice(0, 24); e.target.value = set.name; saveSet(); renderWelcome(); };
  $('lsex').value = set.sex; $('lage').value = set.age; $('lheight').value = set.height;
  $('lsex').onchange = e => { set.sex = e.target.value; saveSet(); kcalNote(); renderWelcome(); };
  $('lage').onchange = e => { const v = Math.round(+e.target.value); set.age = v >= 12 && v <= 100 ? v : ''; e.target.value = set.age; saveSet(); fillZones(); kcalNote(); renderWelcome(); };
  $('zsel').onchange = e => { set.zone = e.target.value; saveSet(); };
  $('lkcal').value = set.kcalM; $('lkcal').onchange = e => { set.kcalM = e.target.value; saveSet(); kcalNote(); };
  $('lhrmax').value = set.hrmax; $('lzlo').value = set.zlo; $('lzhi').value = set.zhi;
  $('lhrmax').onchange = e => { const v = Math.round(+e.target.value); set.hrmax = v >= 120 && v <= 230 ? v : ''; e.target.value = set.hrmax; saveSet(); fillZones(); kcalNote(); };
  for (const [id, f] of [['lzlo', 'zlo'], ['lzhi', 'zhi']]) $(id).onchange = e => { const v = Math.round(+e.target.value); set[f] = v >= 60 && v <= 230 ? v : ''; e.target.value = set[f]; saveSet(); fillZones(); };
  $('lheight').onchange = e => { const v = Math.round(+e.target.value); set.height = v >= 120 && v <= 230 ? v : ''; e.target.value = set.height; saveSet(); renderWelcome(); };
}
