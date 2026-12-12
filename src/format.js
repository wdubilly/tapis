// Fonctions de mise en forme et petits utilitaires, sans état.
import { L } from './i18n.js';
import { U, dst } from './units.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
  return (h ? h + ':' + String(m).padStart(2,'0') : String(m).padStart(2,'0')) + ':' + String(x).padStart(2,'0'); };
export const n1 = v => (+v).toLocaleString(L.loc, {minimumFractionDigits:1, maximumFractionDigits:1});
export const n0 = v => (+v).toLocaleString(L.loc, {maximumFractionDigits:1});
export const nf = v => Math.round(v).toLocaleString(L.loc);
export const hm = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? h + ' h ' + String(m).padStart(2, '0') : m + ' min'; };
export const sum = (a, f) => a.reduce((x, r) => x + (+r[f] || 0), 0);
export const sn = v => String(Math.round(v * 10) / 10).replace('.', ' virgule ');
// distance annoncée par le coach : « 12 virgule 2 kilomètres » (ou en miles)
export const sayDist = km => sn(Math.round(dst(km) * 10) / 10) + ' ' + (U.mi ? 'miles' : 'kilomètres');
export const phrase = (s, i) => sn(s) + ' kilomètres heure, ' + (i > 0 ? 'pente ' + sn(i) + ' pour cent' : 'sur le plat');
export const minutes = s => { const m = Math.floor(s / 60), x = Math.round(s % 60);
  return (m ? m + ' minute' + (m > 1 ? 's' : '') : '') + (x && m < 5 ? (m ? ' ' : '') + x + ' secondes' : ''); };
export const hex = v => [...new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength)].map(b => b.toString(16).padStart(2,'0')).join(' ');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type}));
  a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
