// Les motifs des matières calculées (material-recipe.js) : un relief de 0 à 1 par pixel, qui se répète sans couture sur les deux axes,
// puis la couleur (des gris, que la teinte du mur colore) et la normale qu'on en tire. Calculés sur l'appareil, rien à télécharger.
// Idée reprise de l'atelier CUBE (une texture décrite par des couches, puis calculée), code écrit ici pour des murs de ville.
import { hash32 } from "./facade-seed.js";
/** Les motifs connus. */
export const PATTERNS = ["enduit", "brique", "pierre", "bois"];
const fract = (x) => x - Math.floor(x);
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (i, n) => ((i % n) + n) % n;
/** Un bruit doux de `cells` cases par côté, qui se raccorde au bord opposé (la texture se répète sur le mur). */
export function noise(u, v, cells, seed) {
    const at = (i, j) => hash32((wrap(i, cells) * 7919 + wrap(j, cells)) ^ seed) / 4294967296;
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j);
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a, low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
    return top + (low - top) * b;
}
/** Le joint : 0 dans le joint, 1 au cœur de la pièce, un biseau de `bevel` entre les deux (distances en hauteur de rang). */
const joint = (d, width, bevel) => Math.min(1, Math.max(0, (d - width) / bevel));
/** Des rangs de pièces (briques, pierres) décalés d'une demi-pièce un rang sur deux : distance au bord et tirage propre à chaque pièce. */
function courses(u, v, rows, colsOf, seed) {
    const row = Math.floor(v * rows), y = fract(v * rows), cols = colsOf(row), shift = row % 2 === 0 ? 0 : 0.5 / cols;
    const x = fract((u + shift) * cols), col = Math.floor(fract(u + shift) * cols);
    const edge = Math.min(x * (rows / cols), (1 - x) * (rows / cols), y, 1 - y);
    return { edge, piece: hash32(row * 131 + col * 17 + seed) / 4294967296 };
}
/** Le relief et la clarté (0 à 1) d'un point du motif `kind`. */
export function sample(kind, u, v, seed) {
    const fine = noise(u, v, 32, seed + 1) - 0.5;
    if (kind === "enduit") {
        const h = 0.5 + 0.7 * (noise(u, v, 4, seed) - 0.5) + 0.3 * fine;
        return { height: h, light: 0.9 + 0.1 * (h - 0.5) };
    }
    if (kind === "bois") {
        const x = fract(u * 6), plank = Math.floor(u * 6), grain = Math.sin((x * 3 + noise(u, v, 4, seed + plank) * 1.2 + plank * 0.37) * 2 * Math.PI);
        const gap = joint(Math.min(x, 1 - x) * 6, 0.04, 0.05);
        return { height: gap * (0.85 + 0.15 * grain), light: gap * (0.8 + 0.05 * grain + 0.06 * fine) + (1 - gap) * 0.5 };
    }
    const stone = kind === "pierre";
    const c = stone ? courses(u, v, 4, (row) => 2 + (hash32(row ^ seed) % 2), seed) : courses(u, v, 12, () => 4, seed);
    const face = joint(c.edge, stone ? 0.025 : 0.09, stone ? 0.05 : 0.08);
    const body = (stone ? 0.76 : 0.72) + (stone ? 0.16 : 0.12) * (c.piece - 0.5) + 0.12 * fine;
    return { height: face * (0.9 + 0.1 * fine), light: face * body + (1 - face) * 0.93 };   // le joint, plus clair que la pièce
}
/** Le motif `kind` en `size` × `size` pixels : relief et clarté, rangés ligne par ligne. */
export function patternOf(kind, size, seed = 0) {
    const height = new Float32Array(size * size), light = new Float32Array(size * size);
    for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
            const s = sample(kind, (x + 0.5) / size, (y + 0.5) / size, seed);
            height[y * size + x] = s.height;
            light[y * size + x] = s.light;
        }
    return { size, height, light };
}
/** La couleur, en gris RGBA, et sa clarté moyenne : la teinte du mur la divise pour tomber juste (material-mesh.js). */
export function albedoPixels({ size, light }) {
    const out = new Uint8Array(size * size * 4);
    let sum = 0;
    light.forEach((l, i) => {
        const g = Math.round(255 * Math.min(1, Math.max(0, l)));
        out.set([g, g, g, 255], i * 4);
        sum += g;
    });
    return { pixels: out, mean: Math.round(sum / light.length) };
}
/** La normale tirée du relief (différences entre voisins, raccordées au bord opposé) ; `strength` creuse plus ou moins les joints. */
export function normalPixels({ size, height }, strength) {
    const out = new Uint8Array(size * size * 4);
    const h = (x, y) => height[wrap(y, size) * size + wrap(x, size)];
    for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
            const dx = (h(x + 1, y) - h(x - 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength, n = Math.hypot(dx, dy, 1);
            out.set([Math.round((0.5 - dx / n / 2) * 255), Math.round((0.5 - dy / n / 2) * 255), Math.round((0.5 + 0.5 / n) * 255), 255], (y * size + x) * 4);
        }
    return out;
}
