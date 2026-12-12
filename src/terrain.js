// Relief d'un tracé sans altitudes, lu dans les tuiles de terrain libres d'AWS (format Terrarium, celles de la carte 3D) :
import { t } from './i18n.js';
// aucun service tiers, pas de limite de demandes, usage commercial permis. Comparé à l'altimétrie IGN : quelques mètres d'écart.
export const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const Z = 12, N = 256;   // zoom 12 : un pixel ≈ 25 à 38 m, la finesse des données sources ; un parcours tient en quelques tuiles
const net = () => t('relief introuvable. Vérifie la connexion internet et réessaie');

// position du point en pixels du monde (projection Web Mercator) au zoom Z
export function pixel(lat, lon) {
  const n = N * 2 ** Z, s = Math.sin(lat * Math.PI / 180);
  return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}
// altitude codée dans un pixel Terrarium : rouge × 256 + vert + bleu / 256 − 32768 mètres
export const height = (d, i) => d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;

// pixels d'une tuile (RVBA) ; réseau coupé, tuile absente ou image illisible : message clair
async function tile(x, y) {
  try {
    const r = await fetch(DEM.replace('{z}', Z).replace('{x}', x).replace('{y}', y));
    if (!r.ok) throw new Error(r.status);
    const c = new OffscreenCanvas(N, N).getContext('2d');
    c.drawImage(await createImageBitmap(await r.blob()), 0, 0);
    return c.getImageData(0, 0, N, N).data;
  } catch { throw new Error(net()); }
}
// altitude interpolée entre les 4 pixels voisins (repérés par leur centre), sans sortir de la tuile
function sample(d, px, py) {
  const cl = (v, a, b) => Math.min(Math.max(v, a), b), x = cl(Math.floor(px - .5), 0, N - 2), y = cl(Math.floor(py - .5), 0, N - 2);
  const fx = cl(px - .5 - x, 0, 1), fy = cl(py - .5 - y, 0, 1), h = (i, j) => height(d, ((y + j) * N + x + i) * 4);
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}
// [[lat, lon, altitude], …] : chaque tuile n'est chargée qu'une fois, toutes en parallèle
export async function relief(pts) {
  const tiles = new Map();
  return Promise.all(pts.map(async ([lat, lon]) => {
    const [X, Y] = pixel(lat, lon), tx = Math.floor(X / N), ty = Math.floor(Y / N), k = tx + '/' + ty;
    if (!tiles.has(k)) tiles.set(k, tile(tx, ty));
    return [lat, lon, sample(await tiles.get(k), X - tx * N, Y - ty * N)];
  }));
}
