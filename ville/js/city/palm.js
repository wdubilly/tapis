// Les palmiers, produits par code (gen-07) : aucun pack CC0 de palmiers n'a pu être téléchargé sans le demandeur, la fiche autorise
// les formes produites par code. Un stipe courbé et annelé, une couronne de palmes qui retombent, en couleurs par sommet : environ
// 200 triangles, sans texture. Chaque variante est une « essence palmier » du pack (`tree-instances.js`), instanciée comme un arbre.
import { Color } from "three";
import { addQuad, newSoup, soupGeometry } from "./soup.js";
/** Hauteur du stipe (m) et inclinaison de sa tête (m de décalage) des variantes. */
/** Des stipes franchement courbés, comme sur les promenades de bord de mer ; chaque arbre est tourné au hasard (tree-instances.js), la courbe part donc dans tous les sens. */
export const PALM_SHAPES = [{ height: 5.5, lean: 1.8 }, { height: 7, lean: 2.6 }, { height: 8.5, lean: 1.2 }];
export const TRUNK_SIDES = 6;
export const TRUNK_RINGS = 6;
export const FRONDS = 8;
export const FROND_SEGMENTS = 4;
const FROND_LENGTH_M = 3.2;
const BARK = [new Color(0x9a8064), new Color(0xb39a7a)];
const FROND_TOP = new Color(0x5fae3c);
const FROND_UNDER = new Color(0x3f7f2a);
/** Le centre du stipe à la hauteur relative t (0 au pied, 1 à la tête) : la courbure croît vers le haut. */
const spine = (shape, t) => [shape.lean * t * t, shape.height * t];
function addTrunk(soup, shape) {
    for (let ring = 0; ring < TRUNK_RINGS; ring++) {
        const [t0, t1] = [ring / TRUNK_RINGS, (ring + 1) / TRUNK_RINGS];
        const [[x0, y0], [x1, y1]] = [spine(shape, t0), spine(shape, t1)];
        const [r0, r1] = [0.22 - 0.07 * t0, 0.22 - 0.07 * t1];
        for (let side = 0; side < TRUNK_SIDES; side++) {
            const [a0, a1] = [(side / TRUNK_SIDES) * 2 * Math.PI, ((side + 1) / TRUNK_SIDES) * 2 * Math.PI];
            const at = (x, y, r, a) => [x + r * Math.cos(a), y, r * Math.sin(a)];
            const mid = (a0 + a1) / 2;
            addQuad(soup, at(x0, y0, r0, a0), at(x0, y0, r0, a1), at(x1, y1, r1, a1), at(x1, y1, r1, a0), BARK[ring % 2], [Math.cos(mid), 0, Math.sin(mid)]);
        }
    }
}
/** Une palme : une bande qui part de la tête, s'élève un peu puis retombe, large au milieu ; ses deux faces sont dessinées. */
function addFrond(soup, head, angle) {
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const point = (s) => [head[0] + dx * FROND_LENGTH_M * s, head[1] + 0.6 * s - 1.8 * s * s, head[2] + dz * FROND_LENGTH_M * s];
    const half = (s) => 0.5 * Math.sin(Math.PI * (0.1 + 0.9 * s));
    const edge = (s, side) => { const [x, y, z] = point(s); return [x - dz * half(s) * side, y, z + dx * half(s) * side]; };
    for (let i = 0; i < FROND_SEGMENTS; i++) {
        const [s0, s1] = [i / FROND_SEGMENTS, (i + 1) / FROND_SEGMENTS];
        const quad = [edge(s0, 1), edge(s1, 1), edge(s1, -1), edge(s0, -1)];
        addQuad(soup, ...quad, FROND_TOP, [0, 1, 0]);
        addQuad(soup, ...quad, FROND_UNDER, [0, -1, 0]);
    }
}
/** La géométrie d'un palmier (pied en 0, 0, 0). */
export function palmGeometry(shape) {
    const soup = newSoup();
    addTrunk(soup, shape);
    const [x, y] = spine(shape, 1);
    for (let k = 0; k < FRONDS; k++)
        addFrond(soup, [x, y, 0], (k / FRONDS) * 2 * Math.PI + 0.3);
    return soupGeometry(soup);
}
/** Les variantes de l'essence « palmier », au format des variantes du pack (pas de feuillage à texture). */
export const palmVariants = () => PALM_SHAPES.map((shape, i) => ({ name: `palmier-${String(i + 1)}`, essence: "palmier", bark: palmGeometry(shape), leaves: null }));
