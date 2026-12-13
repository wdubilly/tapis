// Aperçus des randonnées d'exemple (gpx/*.gpx) : tracé vu du ciel et profil du dénivelé, en chemins SVG courts.
// À relancer si un exemple change : node tools/sample-shapes.mjs > src/sample-shapes.js
import fs from 'node:fs';
import { profD, traceD } from '../src/shape.js';

const files = fs.readdirSync('gpx').filter(f => f.endsWith('.gpx')).sort();
const out = {};
for (const f of files) {
  const x = fs.readFileSync('gpx/' + f, 'utf8');
  const pts = [...x.matchAll(/<trkpt lat="([-\d.]+)" lon="([-\d.]+)">(?:<ele>([-\d.]+)<\/ele>)?/g)].map(m => [+m[1], +m[2], +(m[3] ?? 0)]);
  // altitudes prises à distance régulière le long du tracé (65 points, comme le tracé)
  const c = Math.cos(pts[0][0] * Math.PI / 180), d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot((pts[i][1] - pts[i - 1][1]) * c, pts[i][0] - pts[i - 1][0]));
  const el = Array.from({length: 65}, (_, k) => pts[Math.max(0, d.findIndex(v => v >= d.at(-1) * k / 64))][2]);
  out[f] = [traceD(pts.map(([la, lo]) => [la, lo])), profD(el)];
}
console.log('// Généré par tools/sample-shapes.mjs depuis gpx/*.gpx : ne pas modifier à la main.');
console.log('// Pour chaque exemple : tracé (carré 100 × 100, nord en haut) et profil du dénivelé (100 × 30).');
console.log('export const SHAPES = {');
for (const [f, [tr, pr]] of Object.entries(out)) console.log("  '" + f + "': ['" + tr + "',\n    '" + pr + "'],");
console.log('};');
