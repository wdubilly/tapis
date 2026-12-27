// Fonctions de mise en forme et petits utilitaires, sans état.
import { L, t } from './i18n.js';
import { U, dst, spd } from './units.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
  return (h ? h + ':' + String(m).padStart(2,'0') : String(m).padStart(2,'0')) + ':' + String(x).padStart(2,'0'); };
// formateurs gardés, par jeu d'options puis par langue : en créer un pour chaque nombre ou date coûte cher (l'Historique en écrit des centaines)
const kept = new Map();
const intl = (Kind, o) => { const byLoc = kept.get(o) || kept.set(o, new Map()).get(o), k = String(L.loc);
  return byLoc.get(k) || byLoc.set(k, new Kind(L.loc, o)).get(k); };
/** Un nombre avec ces options d'Intl.NumberFormat (`o` : objet constant, il sert de clé). */
export const num = (v, o) => intl(Intl.NumberFormat, o).format(v);
/** Une date avec ces options d'Intl.DateTimeFormat (`o` : objet constant) ; date invalide : « Invalid Date », comme toLocaleDateString. */
export const day = (ts, o) => { const d = new Date(ts); return isNaN(d) ? String(d) : intl(Intl.DateTimeFormat, o).format(d); };
const ONE = {minimumFractionDigits:1, maximumFractionDigits:1}, UPTO1 = {maximumFractionDigits:1}, PLAIN = {};
export const n1 = v => num(+v, ONE);
export const n0 = v => num(+v, UPTO1);
export const nf = v => num(Math.round(v), PLAIN);
export const hm = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? h + ' h ' + String(m).padStart(2, '0') : m + ' min'; };
export const sum = (a, f) => a.reduce((x, r) => x + (+r[f] || 0), 0);
// nombre prononcé par le coach : « 4 virgule 5 » en français, « 4.5 » (lu « four point five ») en anglais, japonais, chinois
export const sn = v => { const s = String(Math.round(v * 10) / 10), c = {fr: ' virgule ', de: ' Komma ', es: ' coma ', it: ' virgola ', pt: ' vírgula ', nl: ' komma ', pl: ' przecinek '}[L.lang]; return c ? s.replace('.', c) : s; };
// distance annoncée par le coach : « 12 virgule 2 kilomètres » (ou en miles)
export const sayDist = km => t(U.mi ? '{v} miles' : '{v} kilomètres', {v: sn(dst(km))});
/** La consigne dite par le coach ; `street` : en ville 3D, la pente suit la rue, elle n'est pas annoncée. */
export const phrase = (s, i, street) => t(U.mi ? '{v} miles à l\'heure' : '{v} kilomètres heure', {v: sn(spd(s))}) + (street ? ', ' + t('la pente suit la rue') : ', ' + (i > 0 ? t('pente {v} pour cent', {v: sn(i)}) : t('sur le plat')));
export const minutes = s => { const m = Math.floor(s / 60), x = Math.round(s % 60);
  return (m ? t(m > 1 ? '{n} minutes' : '{n} minute', {n: m}) : '') + (x && m < 5 ? (m ? ' ' : '') + t('{n} secondes', {n: x}) : ''); };
export const hex = v => [...new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength)].map(b => b.toString(16).padStart(2,'0')).join(' ');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type}));
  a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
