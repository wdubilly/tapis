// Deux ornements de façade réglés par la recette `batiments` des régions (APP-008) : les azulejos (Portugal), carreaux bleus et
// blancs posés en losanges sur les trumeaux entre les fenêtres, et le moucharabieh (Golfe), oriel de bois ajouré en saillie
// devant la fenêtre du milieu au premier étage. Des triangles ajoutés au maillage des bâtiments, payés sur leur plafond.
import { addQuad, addTriangle } from "./soup.js";
import { at, paint, panel, spend } from "./facade-parts.js";
export const TILE_BLUE = 0x2457a6;
export const TILE_WHITE = 0xf2f0ea;
/** Côté d'un carreau (m), et nombre de carreaux par trumeau et par étage. */
export const TILE_M = 0.42;
const TILES_PER_PIER = 3;
/** Un losange de carreau, centré en (along, y), couché sur le mur. */
function diamond(d, w, along, y, half, hex) {
    const c = paint(d, hex, y);
    const facing = [w.nx, 0, w.nz];
    addTriangle(d.soup, at(w, along - half, y, 0.05), at(w, along, y - half, 0.05), at(w, along + half, y, 0.05), c, facing);
    addTriangle(d.soup, at(w, along - half, y, 0.05), at(w, along + half, y, 0.05), at(w, along, y + half, 0.05), c, facing);
}
/** Les azulejos d'un mur : sur chaque trumeau (entre deux travées) de chaque étage, une colonne de carreaux bleus et blancs. */
export function addAzulejos(d, w, centres) {
    const piers = centres.slice(1).map((c, i) => (c + centres[i]) / 2);
    for (let floor = 0; floor < d.plan.floors; floor++) {
        for (const along of piers) {
            for (let k = 0; k < TILES_PER_PIER; k++) {
                if (!spend(d, 2))
                    return;
                const y = floor * d.plan.floorM + 0.9 + k * TILE_M * 1.1;
                diamond(d, w, along, y, TILE_M / 2, (floor + k) % 2 === 0 ? TILE_BLUE : TILE_WHITE);
            }
        }
    }
}
export const WOOD = 0x8a5a33;
export const LATTICE = 0x5a3a20;
/** Largeur, hauteur et saillie du moucharabieh ; nombre de barreaux du treillis. */
export const ORIEL_M = { width: 1.6, height: 1.8, depth: 0.6 };
const BARS = 4;
/** Le moucharabieh devant la travée `centre`, au premier étage : face, côtés, toit, fond, puis le treillis tant qu'il tient. */
export function addMashrabiya(d, w, centre) {
    if (d.plan.floors < 2 || !spend(d, 10))
        return;
    const { width, height, depth } = ORIEL_M;
    const [a0, a1] = [centre - width / 2, centre + width / 2];
    const y0 = d.plan.floorM + 0.4, y1 = y0 + height;
    panel(d, w, [a0, a1], [y0, y1], depth, WOOD);
    const wood = paint(d, WOOD, y1).multiplyScalar(0.85);
    for (const a of [a0, a1])
        addQuad(d.soup, at(w, a, y0, 0), at(w, a, y0, depth), at(w, a, y1, depth), at(w, a, y1, 0), wood, [a === a0 ? -w.ux : w.ux, 0, a === a0 ? -w.uz : w.uz]);
    addQuad(d.soup, at(w, a0 - 0.1, y1, 0), at(w, a1 + 0.1, y1, 0), at(w, a1 + 0.1, y1, depth + 0.1), at(w, a0 - 0.1, y1, depth + 0.1), paint(d, WOOD, y1), [0, 1, 0]);
    addQuad(d.soup, at(w, a0, y0, depth), at(w, a1, y0, depth), at(w, a1, y0, 0), at(w, a0, y0, 0), wood, [0, -1, 0]);
    for (let k = 1; k <= BARS; k++) {
        if (!spend(d, 4))
            return;
        const a = a0 + (k * width) / (BARS + 1), y = y0 + (k * height) / (BARS + 1);
        panel(d, w, [a - 0.03, a + 0.03], [y0 + 0.1, y1 - 0.1], depth + 0.03, LATTICE);
        panel(d, w, [a0 + 0.1, a1 - 0.1], [y - 0.03, y + 0.03], depth + 0.03, LATTICE);
    }
}
