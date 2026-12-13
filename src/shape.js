// Aperçu d'une randonnée sur carte : tracé vu du ciel (chemin SVG dans un carré 100 × 100, nord en haut)
// et profil du dénivelé (100 × 30). Sert aux randonnées importées (à la volée) et à tools/sample-shapes.mjs.
import { rise, total } from './program.js';

const N = 64, rad = d => d * Math.PI / 180;
const path = ps => ps.map(([x, y], j) => (j ? 'L' : 'M') + Math.round(x) + ' ' + Math.round(y)).join('');
// route : points [latitude, longitude] ; 65 points pris à distance régulière le long du tracé
export function traceD(route) {
  const c = Math.cos(rad(route[0][0])), xy = route.map(([la, lo]) => [rad(lo) * c, -rad(la)]);
  const d = [0]; for (let i = 1; i < xy.length; i++) d.push(d[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const ps = Array.from({length: N + 1}, (_, k) => xy[Math.max(0, d.findIndex(v => v >= d.at(-1) * k / N))]);
  const xs = xy.map(p => p[0]), ys = xy.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = 100 / (Math.max(w, h) || 1);
  return path(ps.map(([x, y]) => [(x - x0) * k + (100 - w * k) / 2, (y - y0) * k + (100 - h * k) / 2]));
}
// profil fermé à partir d'altitudes régulièrement espacées (au moins 40 m d'amplitude, pour ne pas exagérer le plat)
export function profD(el) {
  const lo = Math.min(...el), span = Math.max(40, Math.max(...el) - lo);
  return 'M0 30' + path(el.map((e, j) => [100 * j / (el.length - 1), 30 - (e - lo) / span * 26])).replace('M', 'L') + 'L100 30Z';
}
// altitudes d'un parcours, déduites de ses étapes (pente × distance), au fil du temps
export function stepsEl(p) {
  const tot = total(p) || 1, out = []; let a = 0, z = 0, k = 0;
  for (let j = 0; j <= N; j++) { const at = tot * j / N;
    while (k < p.steps.length && a + p.steps[k].d <= at) { a += p.steps[k].d; z += rise(p.steps[k]); k++; }
    out.push(z + (k < p.steps.length ? rise(p.steps[k]) * (at - a) / p.steps[k].d : 0)); }
  return out;
}
// point de départ d'un tracé (premier « M x y »)
export const startOf = d => d.slice(1).split(/[ L]/).slice(0, 2);
