// Import GPX : une vraie randonnée rejouée par la pente du tapis.
import { minutes, sn } from './format.js';
import { clampI, clampS } from './program.js';

export function parseGpx(text) {
  const x = new DOMParser().parseFromString(text, 'application/xml');
  if (x.getElementsByTagName('parsererror').length) throw new Error('fichier GPX illisible');
  let els = [...x.getElementsByTagNameNS('*', 'trkpt')]; if (!els.length) els = [...x.getElementsByTagNameNS('*', 'rtept')];
  const pts = []; let lastE = NaN;
  for (const e of els) { const lat = +e.getAttribute('lat'), lon = +e.getAttribute('lon'); let ele = parseFloat(e.getElementsByTagNameNS('*', 'ele')[0]?.textContent);
    if (!isFinite(lat) || !isFinite(lon)) continue; if (isFinite(ele)) lastE = ele; else ele = lastE; pts.push([lat, lon, ele]); }
  if (pts.length < 2) throw new Error('aucun tracé trouvé dans ce fichier');
  const fe = pts.find(q => isFinite(q[2]));
  if (!fe) throw new Error('ce tracé n\'a pas d\'altitudes. Exporte-le avec l\'altitude (Komoot, Visorando, Strava et AllTrails le font)');
  for (const q of pts) { if (isFinite(q[2])) break; q[2] = fe[2]; }
  const R = 6371000, rad = Math.PI / 180, out = [[0, pts[0][2]]]; let d = 0;
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], dl = (b[0] - a[0]) * rad, dn = (b[1] - a[1]) * rad;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dn / 2) ** 2; d += 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); out.push([d, b[2]]); }
  // altitude tous les 50 m, lissée sur 250 m (l'altitude GPS est bruitée)
  const N = Math.floor(d / 50), z = []; let j = 0;
  for (let k = 0; k <= N; k++) { const at = k * 50; while (j < out.length - 2 && out[j + 1][0] < at) j++;
    const [d0, e0] = out[j], [d1, e1] = out[Math.min(j + 1, out.length - 1)]; z.push(e0 + (e1 - e0) * (d1 > d0 ? Math.min(1, Math.max(0, (at - d0) / (d1 - d0))) : 0)); }
  const zs = z.map((_, k) => { let a = 0, n = 0; for (let i = Math.max(0, k - 2); i <= Math.min(z.length - 1, k + 2); i++) { a += z[i]; n++; } return a / n; });
  let dp = 0; for (let k = 1; k < zs.length; k++) dp += Math.max(0, zs[k] - zs[k - 1]);
  const name = (x.getElementsByTagNameNS('*', 'trk')[0] || x.getElementsByTagNameNS('*', 'metadata')[0] || x).getElementsByTagNameNS('*', 'name')[0]?.textContent?.trim() || '';
  return {z:zs, dist:d, dp, name};
}
export function gpxProg(g, base, maxMin, name) {
  if (g.dist < 300 || g.z.length < 3) throw new Error('tracé trop court');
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
  if (!out.length) throw new Error('tracé trop court');
  const nm = name || g.name || 'Randonnée importée', set1 = (k, t) => { if (out[k] && !out[k].say) out[k].say = t; };
  out[0].say = 'Départ de ' + nm + '. ' + sn(Math.round(g.dist / 100) / 10) + ' kilomètres' + (f < 1 ? ', raccourcis à ' + minutes(maxMin * 60) : '') + ', et ' + Math.round(g.dp * f) + ' mètres de dénivelé positif.';
  const steep = out.reduce((a, x, k) => x.i > out[a].i ? k : a, 0); if (out[steep].i >= 4) set1(steep, 'Le passage le plus raide du parcours : ' + out[steep].i + ' pour cent. Petits pas, buste droit.');
  let zc = 0, zmax = -Infinity, top = -1; out.forEach((x, k) => { zc += x.rise; if (zc > zmax) { zmax = zc; top = k; } });
  if (top >= 0 && top < out.length - 1 && out[top + 1].raw < 0) set1(top + 1, 'Tu as atteint le point le plus haut du parcours. Bravo !');
  const dn = out.findIndex(x => x.raw < -3); if (dn > 0) set1(dn, 'Sur le vrai sentier, ça descend : le tapis reste à plat. Profites-en pour récupérer.');
  set1(out.length - 1, 'Dernière portion, l\'arrivée approche.');
  const st = [{d:180, s:Math.round(clampS(base - .6) * 10) / 10, i:0, say:'Échauffement avant le départ de la randonnée.'},
    ...out.map(({d, s, i, say}) => ({d, s, i, say})), {d:180, s:Math.round(clampS(base - .8) * 10) / 10, i:0, say:'Arrivée ! Retour au calme, bravo pour cette randonnée.'}];
  return {id:'p' + Date.now(), theme:g.dp / (g.dist / 1000) > 35 ? 'montagne' : 'foret', name:nm.slice(0, 60), steps:st};
}
