// Vignettes des villes en 3D (src/villes.js) : la forme de chaque boucle (ville/data/<ville>-boucle.json), réduite à une soixantaine de
// points et tracée dans un carré de 64 : ville/data/vignettes.json, une ligne par ville. À relancer après `npm run city` : npm run vignettes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync('ville/data/villes.json', 'utf8')), out = {};
for (const c of Object.values(catalog)) {
  const f = 'ville/' + c.file.replace(/\.json$/, '-boucle.json');
  if (!existsSync(f)) continue;
  const all = JSON.parse(readFileSync(f, 'utf8')).geometry.coordinates, step = Math.max(1, Math.ceil(all.length / 60));
  const pts = all.filter((_, i) => i % step === 0).concat([all.at(-1)]), k = Math.cos(pts[0][1] * Math.PI / 180);
  const xs = pts.map(p => p[0] * k), ys = pts.map(p => -p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, sc = 44 / (Math.max(w, h) || 1), dx = 10 + (44 - w * sc) / 2, dy = 10 + (44 - h * sc) / 2;
  out[c.itinerary] = pts.map((p, i) => (i ? 'L' : 'M') + (dx + (xs[i] - x0) * sc).toFixed(1) + ' ' + (dy + (ys[i] - y0) * sc).toFixed(1)).join('');
}
writeFileSync('ville/data/vignettes.json', '{\n' + Object.entries(out).map(([id, d]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(d)).join(',\n') + '\n}\n');
console.log(Object.keys(out).length + ' vignettes écrites dans ville/data/vignettes.json');
