// Géographie d'un tracé : distances, profil d'altitude, position le long du parcours, relief demandé en ligne.
const R = 6371000, rad = Math.PI / 180;
export const ELEV = 'https://api.open-meteo.com/v1/elevation';

// distance en mètres entre deux points [lat, lon]
export const hav = (a, b) => { const dl = (b[0] - a[0]) * rad, dn = (b[1] - a[1]) * rad;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); };
export const cumul = pts => pts.reduce((c, q, k) => { c.push(k ? c[k - 1] + hav(pts[k - 1], q) : 0); return c; }, []);
// garde au plus n points, régulièrement répartis (premier et dernier compris)
export const thin = (pts, n = 400) => pts.length <= n ? pts : Array.from({length:n}, (_, k) => pts[Math.round(k * (pts.length - 1) / (n - 1))]);
// cap en degrés (0 = nord, 90 = est) pour aller de a vers b
export const bearing = (a, b) => { const dn = (b[1] - a[1]) * rad, y = Math.sin(dn) * Math.cos(b[0] * rad),
  x = Math.cos(a[0] * rad) * Math.sin(b[0] * rad) - Math.sin(a[0] * rad) * Math.cos(b[0] * rad) * Math.cos(dn); return (Math.atan2(y, x) / rad + 360) % 360; };

// point situé à m mètres du départ ; k = indice du point suivant du tracé
export function at(pts, cum, m) {
  m = Math.min(cum.at(-1), Math.max(0, m)); let k = 1;
  while (k < pts.length - 1 && cum[k] < m) k++;
  const a = pts[k - 1], b = pts[k], f = cum[k] > cum[k - 1] ? (m - cum[k - 1]) / (cum[k] - cum[k - 1]) : 0;
  return {p:[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], k};
}
// position et direction du regard (de 30 m derrière à 120 m devant : la caméra ne tremble pas dans les lacets)
export function along(pts, cum, m) {
  const {p, k} = at(pts, cum, m);
  return {lat:p[0], lon:p[1], k, brg:bearing(at(pts, cum, m - 30).p, at(pts, cum, m + 120).p)};
}

// profil d'altitude : un point tous les 50 m, lissé sur 250 m (l'altitude GPS est bruitée)
export function profile(pts, name = '') {
  const fe = pts.find(q => isFinite(q[2]));
  if (!fe) throw new Error('ce tracé n\'a pas d\'altitudes');
  let last = fe[2]; const ps = pts.map(q => { if (isFinite(q[2])) last = q[2]; return [q[0], q[1], last]; });
  const c = cumul(ps), d = c.at(-1), N = Math.floor(d / 50), z = []; let j = 0;
  for (let k = 0; k <= N; k++) { const a = k * 50; while (j < ps.length - 2 && c[j + 1] < a) j++;
    const d0 = c[j], e0 = ps[j][2], j1 = Math.min(j + 1, ps.length - 1), d1 = c[j1], e1 = ps[j1][2];
    z.push(e0 + (e1 - e0) * (d1 > d0 ? Math.min(1, Math.max(0, (a - d0) / (d1 - d0))) : 0)); }
  const zs = z.map((_, k) => { let a = 0, n = 0; for (let i = Math.max(0, k - 2); i <= Math.min(z.length - 1, k + 2); i++) { a += z[i]; n++; } return a / n; });
  let dp = 0; for (let k = 1; k < zs.length; k++) dp += Math.max(0, zs[k] - zs[k - 1]);
  const r5 = v => Math.round(v * 1e5) / 1e5;
  return {z:zs, dist:d, dp, name, track:thin(ps).map(q => [r5(q[0]), r5(q[1])])};
}

// altitudes manquantes : demandées au service gratuit Open-Meteo (modèle de terrain Copernicus), par paquets de 100 points
const NET = 'relief introuvable. Vérifie la connexion internet et réessaie';
// le service limite le nombre de points demandés par minute (réponse 429) : on patiente 10 puis 20 s avant d'abandonner
async function getJson(url) {
  for (let n = 0; ; n++) {
    const r = await fetch(url).catch(() => null);
    if (r?.status === 429 && n < 2) { await new Promise(ok => setTimeout(ok, 10000 * (n + 1))); continue; }
    if (r?.status === 429) throw new Error('le service de relief est saturé (trop de demandes). Réessaie dans une minute');
    if (!r?.ok) throw new Error(NET);
    return r.json().catch(() => { throw new Error(NET); });
  }
}
export async function relief(pts) {
  const out = [];
  for (let k = 0; k < pts.length; k += 100) {
    const c = pts.slice(k, k + 100), q = i => c.map(p => p[i].toFixed(5)).join(','), j = await getJson(ELEV + '?latitude=' + q(0) + '&longitude=' + q(1));
    c.forEach((p, i) => out.push([p[0], p[1], Number(j.elevation?.[i] ?? NaN)]));
  }
  return out;
}
