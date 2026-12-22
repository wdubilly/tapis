// Fonctions de mise en forme et petits utilitaires, sans état.
import { L, t } from './i18n.js';
import { U, dst, spd } from './units.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
  return (h ? h + ':' + String(m).padStart(2,'0') : String(m).padStart(2,'0')) + ':' + String(x).padStart(2,'0'); };
export const n1 = v => (+v).toLocaleString(L.loc, {minimumFractionDigits:1, maximumFractionDigits:1});
export const n0 = v => (+v).toLocaleString(L.loc, {maximumFractionDigits:1});
export const nf = v => Math.round(v).toLocaleString(L.loc);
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
