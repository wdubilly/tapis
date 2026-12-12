// Import GPX : une vraie randonnée rejouée par la pente du tapis (et affichée sur la carte).
import { minutes, sayDist } from './format.js';
import { profile, thin } from './geo.js';
import { t } from './i18n.js';
import { relief } from './terrain.js';
import { clampI, clampS } from './program.js';

// Lit un GPX : nom et points [lat, lon, altitude] (NaN si absente).
export function readGpx(text) {
  const x = new DOMParser().parseFromString(text, 'application/xml');
  if (x.getElementsByTagName('parsererror').length) throw new Error(t('fichier GPX illisible'));
  let els = [...x.getElementsByTagNameNS('*', 'trkpt')]; if (!els.length) els = [...x.getElementsByTagNameNS('*', 'rtept')];
  const pts = [];
  for (const e of els) { const lat = +e.getAttribute('lat'), lon = +e.getAttribute('lon');
    if (isFinite(lat) && isFinite(lon)) pts.push([lat, lon, parseFloat(e.getElementsByTagNameNS('*', 'ele')[0]?.textContent)]); }
  if (pts.length < 2) throw new Error(t('aucun tracé trouvé dans ce fichier'));
  const name = (x.getElementsByTagNameNS('*', 'trk')[0] || x.getElementsByTagNameNS('*', 'metadata')[0] || x).getElementsByTagNameNS('*', 'name')[0]?.textContent?.trim() || '';
  return {name, pts};
}
export const parseGpx = text => { const r = readGpx(text); return profile(r.pts, r.name); };
// Comme parseGpx, mais un tracé sans altitudes (dessiné sur une carte) reçoit le vrai relief, lu dans les tuiles de terrain.
export async function loadGpx(text) { const r = readGpx(text); return profile(r.pts.some(q => isFinite(q[2])) ? r.pts : await relief(thin(r.pts)), r.name); }
// Échauffement sur le sentier (plus de 3 minutes sur place) : les 3 premières minutes du tracé à vitesse douce, pente 2 % au plus.
// Même distance qu'au départ : les étapes ralenties durent un peu plus. Rend [étapes, nombre d'étapes d'échauffement].
const WU = 180;
export function warm(steps, ws) {
  const out = []; let acc = 0, n = 0;
  for (const st of steps) {
    if (acc >= WU) { out.push(st); continue; }
    const a = Math.min(st.d, WU - acc), s = Math.min(st.s, ws); acc += st.d; n++;
    out.push({...st, d:Math.max(30, Math.round(a * st.s / s / 30) * 30), s, i:Math.min(st.i, 2)});
    if (st.d > a) out.push({...st, d:st.d - a, say:''});
  }
  return [out, n];
}
// randonnée enregistrée avant (échauffement de 3 minutes sur place en 1re étape) : convertie, l'endroit de reprise n'est plus valable
export function modernize(p) {
  if (!p.route || p.wu || p.steps.length < 3) return false;
  const [w, ...rest] = p.steps, end = rest.pop(), [mid, n] = warm(rest, w.s);
  p.steps = [...mid, end]; p.wu = n; return true;
}
export function gpxProg(g, base, maxMin, name) {
  if (g.dist < 300 || g.z.length < 3) throw new Error(t('tracé trop court'));
  let steps;
  for (const chunk of [4, 6, 8, 12, 20, 30, 50, 80, 120]) {   // en tronçons de 50 m : de 200 m à 6 km
    steps = [];
    for (let k = 0; k < g.z.length - 1; k += chunk) {
      const e = Math.min(k + chunk, g.z.length - 1), len = (e - k) * 50, raw = (g.z[e] - g.z[k]) / len * 100, i = Math.round(clampI(raw)), last = steps.at(-1);
      if (last && last.i === i) { last.len += len; last.raw = Math.min(last.raw, raw); last.up += Math.max(0, g.z[e] - g.z[k]); }
      else steps.push({len, i, raw, up:Math.max(0, g.z[e] - g.z[k])});
    }
    if (steps.length <= 40) break;
  }
  let tot = 0;
  for (const st of steps) { st.s = Math.round(clampS(Math.max(base * .7, base * (1 - .02 * st.i))) * 10) / 10; st.d = st.len / (st.s / 3.6); tot += st.d; }
  const f = maxMin > 0 && tot > maxMin * 60 ? maxMin * 60 / tot : 1, out = [];
  // durées arrondies à 30 s (pas de l'éditeur) ; les tronçons plus courts sont fondus dans le précédent
  for (const st of steps) { const d = Math.round(st.d * f / 30) * 30, last = out.at(-1);
    if (d < 30) { if (last) last.d += Math.round(st.d * f / 30) * 30; continue; }
    out.push({d:Math.max(30, d), s:st.s, i:st.i, say:'', raw:st.raw, rise:st.raw * st.len / 100}); }
  if (!out.length) throw new Error(t('tracé trop court'));
  const nm = name || g.name || t('Randonnée importée'), set1 = (k, txt) => { if (out[k] && !out[k].say) out[k].say = txt; };
  out[0].say = t('Départ de {nom}. {dist}{court}, et {m} mètres de dénivelé positif. Trois minutes en douceur pour t\'échauffer, puis le sentier donne le rythme.', {nom: nm, dist: sayDist(g.dist / 1000), court: f < 1 ? t(', raccourcis à {d}', {d: minutes(maxMin * 60)}) : '', m: Math.round(g.dp * f)});
  const steep = out.reduce((a, x, k) => x.i > out[a].i ? k : a, 0); if (out[steep].i >= 4) set1(steep, t('Le passage le plus raide du parcours : {i} pour cent. Petits pas, buste droit.', {i: out[steep].i}));
  let zc = 0, zmax = -Infinity, top = -1; out.forEach((x, k) => { zc += x.rise; if (zc > zmax) { zmax = zc; top = k; } });
  if (top >= 0 && top < out.length - 1 && out[top + 1].raw < 0) set1(top + 1, t('Tu as atteint le point le plus haut du parcours. Bravo !'));
  const dn = out.findIndex(x => x.raw < -3); if (dn > 0) set1(dn, t('Sur le vrai sentier, ça descend : le tapis reste à plat. Profites-en pour récupérer.'));
  set1(out.length - 1, t('Dernière portion, l\'arrivée approche.'));
  const [walk, wu] = warm(out.map(({d, s, i, say}) => ({d, s, i, say})), Math.round(clampS(base - .6) * 10) / 10);
  const st = [...walk, {d:180, s:Math.round(clampS(base - .8) * 10) / 10, i:0, say:t('Arrivée ! Retour au calme, bravo pour cette randonnée.')}];
  // le tracé est gardé pour le mode carte (au plus 400 points)
  return {id:'p' + Date.now(), theme:g.dp / (g.dist / 1000) > 35 ? 'montagne' : 'foret', name:nm.slice(0, 60), steps:st, wu, ...(g.track ? {route:g.track} : {})};
}
