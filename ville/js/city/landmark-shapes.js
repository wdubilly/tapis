// Les formes des repères (gen-09), produites par code : coupole, minaret, clocher, flèche de temple, créneaux, treillis, obélisque,
// fontaine. Chaque forme rend des morceaux colorés (`colored`) posés en (x, z), à partir de la hauteur `y` ; aucune ville nommée.
import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from "three";
import { colored } from "./furniture.js";
const STONE = 0xe9e2d0;
const GOLD = 0xc9a24a;
const LEAD = 0x7c8b90;
const DARK = 0x3a3f46;
const SAFFRON = 0xe07b28;
const WATER = 0x8fc7d8;
const STEEL = 0x9aa3ab;
const CROSS_M = 1.4;
const mast = (r, h, hex, y) => colored(new CylinderGeometry(r, r, h, 6), hex, 0, y + h / 2, 0);
/** Une demi-sphère un peu haussée, sur un tambour. */
function dome(r, hex, drum) {
    const cap = new SphereGeometry(r, 14, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 1.1, 1);
    return [colored(new CylinderGeometry(r, r, drum, 14), STONE, 0, drum / 2, 0), colored(cap, hex, 0, drum, 0)];
}
const cross = (y) => [colored(new BoxGeometry(0.14, CROSS_M, 0.14), GOLD, 0, y + CROSS_M / 2, 0), colored(new BoxGeometry(0.8, 0.14, 0.14), GOLD, 0, y + CROSS_M * 0.68, 0)];
/** La coupole d'une mosquée et son croissant (une pointe dorée). */
export const mosqueDome = (r) => [...dome(r, STONE, r * 0.35), mast(0.07, 1.2, GOLD, r * 1.45)];
/** Un minaret entier (fût, balcon, lanternon, pointe) de hauteur `h`. */
export const minaret = (r, h) => [colored(new CylinderGeometry(r * 0.8, r, h * 0.8, 10), STONE, 0, h * 0.4, 0), ...minaretTop(r * 0.8, h * 0.2, h * 0.8)];
/** Le haut d'un minaret posé sur un fût déjà extrudé. */
export const minaretTop = (r, h, y) => [
    colored(new CylinderGeometry(r * 1.45, r, 0.6, 10), STONE, 0, y + 0.3, 0),
    colored(new CylinderGeometry(r * 0.6, r * 0.6, h * 0.5, 8), STONE, 0, y + 0.6 + h * 0.25, 0),
    colored(new ConeGeometry(r * 0.8, h * 0.4, 8), LEAD, 0, y + 0.6 + h * 0.7, 0),
];
/** Une église à coupole : tambour, coupole de plomb, lanternon, croix. */
export const churchDome = (r) => [...dome(r, LEAD, r * 0.7), colored(new CylinderGeometry(r * 0.18, r * 0.18, r * 0.4, 8), STONE, 0, r * 2, 0), ...cross(r * 2.2)];
/** Un clocher carré de côté `2 r` et de hauteur `h`, baies sombres, flèche et croix. */
export function belfry(r, h) {
    const spire = colored(new ConeGeometry(r * 1.4, h * 0.3, 4).rotateY(Math.PI / 4), LEAD, 0, h * 0.85, 0);
    const bays = [0, Math.PI / 2].map((a) => colored(new BoxGeometry(r * 0.8, h * 0.14, r * 2.06).rotateY(a), DARK, 0, h * 0.57, 0));
    return [colored(new BoxGeometry(r * 2, h * 0.7, r * 2), STONE, 0, h * 0.35, 0), ...bays, spire, ...cross(h)];
}
/** La flèche d'un temple (shikhara) : des étages de plus en plus étroits, un disque, une pointe dorée et un fanion safran. */
export function shikhara(r, h) {
    const floors = 5;
    const steps = Array.from({ length: floors }, (_, i) => {
        const side = 2 * r * (1 - 0.14 * i);
        return colored(new BoxGeometry(side, (h / floors) * 0.94, side), i % 2 === 0 ? 0xe8c79a : 0xd9854f, 0, (h * (i + 0.5)) / floors, 0);
    });
    return [...steps, colored(new CylinderGeometry(r * 0.5, r * 0.5, 0.3, 10), STONE, 0, h + 0.15, 0), mast(0.06, 1.8, GOLD, h), colored(new BoxGeometry(0.9, 0.5, 0.04), SAFFRON, 0.45, h + 1.5, 0)];
}
/** Une tour en treillis : quatre montants qui se rejoignent, des ceintures et des croisillons ; jamais un bloc plein. */
export function lattice(r, h) {
    const parts = [];
    const floors = Math.max(4, Math.round(h / 8));
    const at = (k, t) => { const a = (k + 0.5) * (Math.PI / 2), w = r * (1 - 0.85 * t) * Math.SQRT2; return [Math.cos(a) * w, h * t, Math.sin(a) * w]; };
    for (let f = 0; f < floors; f++)
        for (let k = 0; k < 4; k++) {
            const [low, high] = [f / floors, (f + 1) / floors];
            parts.push(bar(at(k, low), at(k, high), 0.18), bar(at(k, low), at(k + 1, high), 0.09), bar(at(k, high), at(k + 1, high), 0.1));
        }
    return [...parts, mast(0.08, h * 0.12, STEEL, h)];
}
/** Une barre de section carrée entre deux points. */
function bar([x0, y0, z0], [x1, y1, z1], side) {
    const [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0];
    const length = Math.hypot(dx, dy, dz);
    const box = new BoxGeometry(side, length, side).rotateX(Math.acos(dy / length)).rotateY(Math.atan2(dx, dz));
    return colored(box, STEEL, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}
export const obelisk = (r, h) => [
    colored(new BoxGeometry(r * 2.4, h * 0.12, r * 2.4), STONE, 0, h * 0.06, 0),
    colored(new CylinderGeometry(r * 0.6, r, h * 0.8, 4).rotateY(Math.PI / 4), 0xb9846a, 0, h * 0.52, 0),
    colored(new ConeGeometry(r * 0.6, h * 0.08, 4).rotateY(Math.PI / 4), GOLD, 0, h * 0.96, 0),
];
/** Une fontaine : margelle, eau, vasque et jet. */
export const fountain = (r) => [
    colored(new CylinderGeometry(r, r * 1.05, 0.5, 14), STONE, 0, 0.25, 0),
    colored(new CylinderGeometry(r * 0.88, r * 0.88, 0.06, 14), WATER, 0, 0.5, 0),
    colored(new CylinderGeometry(r * 0.35, r * 0.12, 0.35, 10), STONE, 0, 1.1, 0),
    colored(new CylinderGeometry(0.1, 0.16, 1.1, 6), STONE, 0, 0.55, 0),
    colored(new ConeGeometry(Math.min(0.5, r * 0.25), 1.1, 8), WATER, 0, 1.8, 0),
];
/** Les merlons d'un mur crénelé, de `from`, long de `length`, au sommet `y`. */
export function battlements({ from, length, ux, uz }, y, hex) {
    const count = Math.floor(length / 1.6);
    return Array.from({ length: count }, (_, i) => {
        const s = ((i + 0.5) * length) / count;
        return colored(new BoxGeometry(0.8, 0.9, 0.5).rotateY(Math.atan2(-uz, ux)), hex, from.x + ux * s, y + 0.45, from.z + uz * s);
    });
}
/** Les hautes baies sombres d'un lieu de culte, sur un mur `wall`. */
export function tallWindows({ from, length, ux, uz, nx, nz }, h) {
    const count = Math.floor(length / 4);
    return Array.from({ length: count }, (_, i) => {
        const s = ((i + 0.5) * length) / count;
        return colored(new BoxGeometry(0.9, h * 0.45, 0.08).rotateY(Math.atan2(-uz, ux)), DARK, from.x + ux * s + nx * 0.02, h * 0.52, from.z + uz * s + nz * 0.02);
    });
}
