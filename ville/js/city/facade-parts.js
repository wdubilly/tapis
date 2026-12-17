// Les éléments d'une façade, dessinés en triangles colorés (APP-008) : fenêtres, volets, porte, vitrines, balcons, corniche et
// cheminée. Chaque élément se paie sur le plafond de triangles du bâtiment ; un élément qui ne tient plus n'est pas dessiné.
import { Color } from "three";
import { addAwning } from "./shop-awning.js";
import { addVeranda } from "./facade-veranda.js";
import { addAzulejos, addMashrabiya } from "./facade-ornaments.js";
import { addQuad, addTriangle } from "./soup.js";
import { hash32 } from "./facade-seed.js";
import { LIT_SHARE } from "./toon.js";
/** Tailles de fenêtre (largeur, hauteur) selon le style : étroite, haute, large. */
const WINDOWS = [[1, 1.3], [0.9, 1.7], [1.4, 1.2]];
const SILL_M = 0.9;
/** Les couleurs des enseignes lumineuses. */
const NEON = [0xe8303a, 0x2f9be8, 0xf2c230, 0x3ad17a, 0xe84fc0, 0xffffff];
const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
export const spend = (d, triangles) => {
    if (d.left < triangles)
        return false;
    d.left -= triangles;
    return true;
};
export const at = (w, along, y, out) => [w.from.x + w.ux * along + w.nx * out, y, w.from.z + w.uz * along + w.nz * out];
export const paint = (d, hex, y) => new Color(hex).multiplyScalar(d.light(y));
/** Un rectangle posé sur le mur, à `out` mètres devant lui : au moins quelques centimètres, et 3 cm entre deux couches
 *  (cadre, vitre), sinon le téléphone ne les départage plus au loin et elles clignotent. */
export function panel(d, w, [a0, a1], [y0, y1], out, hex) {
    addQuad(d.soup, at(w, a0, y0, out), at(w, a1, y0, out), at(w, a1, y1, out), at(w, a0, y1, out), paint(d, hex, (y0 + y1) / 2), [w.nx, 0, w.nz]);
}
/** Une fenêtre : cadre et vitre, ou une vitrine de commerce au rez-de-chaussée. */
function opening(d, w, centre, floor) {
    const { plan } = d;
    const base = floor * plan.floorM;
    const shop = floor === 0 && plan.shop;
    const [ww, wh] = WINDOWS[plan.windowStyle];
    const half = shop ? plan.bayM * 0.4 : Math.min(ww, plan.bayM * 0.6) / 2;
    const [y0, y1] = shop ? [0.3, Math.min(2.4, plan.floorM - 0.4)] : [base + SILL_M, base + SILL_M + Math.min(wh, plan.floorM - 1.3)];
    if (!spend(d, 4))
        return false;
    panel(d, w, [centre - half - 0.1, centre + half + 0.1], [y0 - 0.1, y1 + 0.1], 0.06, plan.palette.trim);
    const first = d.soup.positions.length / 3;
    panel(d, w, [centre - half, centre + half], [y0, y1], 0.09, plan.palette.glass);
    // La nuit, une vitre sur trois environ s'allume (toon.js) : toujours la même, tirée de sa place.
    const [x, , z] = at(w, centre, y0, 0);
    const seed = hash32(Math.round(x * 10) * 7919 + Math.round(z * 10) * 104729 + floor);
    if (seed % 100 < LIT_SHARE * 100)
        (d.soup.lit ??= []).push([first, d.soup.positions.length / 3]);
    // New York : une enseigne au-dessus de chaque vitrine, qui brille de sa couleur la nuit
    if (shop && plan.signs && spend(d, 2)) {
        const from = d.soup.positions.length / 3;
        panel(d, w, [centre - half, centre + half], [y1 + 0.25, y1 + 0.85], 0.14, NEON[seed % NEON.length]);
        (d.soup.signs ??= []).push([from, d.soup.positions.length / 3]);
    }
    return true;
}
function shutters(d, w, centre, floor) {
    const colour = d.plan.shutters;
    if (colour === undefined || (floor === 0 && d.plan.shop) || !spend(d, 4))
        return;
    const [ww, wh] = WINDOWS[d.plan.windowStyle];
    const reach = Math.min(ww, d.plan.bayM * 0.6) / 2;
    const y0 = floor * d.plan.floorM + SILL_M;
    const y1 = y0 + Math.min(wh, d.plan.floorM - 1.3);
    for (const side of [-1, 1])
        panel(d, w, side < 0 ? [centre - reach - 0.4, centre - reach - 0.05] : [centre + reach + 0.05, centre + reach + 0.4], [y0, y1], 0.07, colour);
}
function balcony(d, w, centre) {
    const half = Math.min(d.plan.bayM * 0.35, 1.1);
    const y = d.plan.floorM + SILL_M - 0.05;
    if (!spend(d, 4))
        return;
    const accent = paint(d, d.plan.palette.accent, y);
    addQuad(d.soup, at(w, centre - half, y, 0), at(w, centre + half, y, 0), at(w, centre + half, y, 0.9), at(w, centre - half, y, 0.9), accent, UP);
    panel(d, w, [centre - half, centre + half], [y, y + 0.8], 0.9, d.plan.palette.accent);
}
function door(d, w, centre) {
    const half = d.plan.shop ? d.plan.entryM / 2 : d.plan.family === "recent" ? 0.65 : 0.5;
    const top = Math.min(2.1, d.plan.floorM - 0.3);
    if (!spend(d, 4))
        return;
    panel(d, w, [centre - half, centre + half], [0, top], 0.07, d.plan.door);
    panel(d, w, [centre - half - 0.15, centre + half + 0.15], [top, top + 0.15], 0.10, d.plan.palette.trim);
}
/** Corniche (1 : fine, 2 : large avec un bandeau au premier étage) : face, dessus et dessous. */
function cornice(d, w) {
    const style = d.plan.cornice;
    if (style === 0 || !spend(d, 6))
        return;
    const [height, out] = style === 1 ? [0.3, 0.15] : [0.5, 0.3];
    const top = d.heightM;
    const trim = d.plan.palette.trim;
    panel(d, w, [0, w.length], [top - height, top], out, trim);
    addQuad(d.soup, at(w, 0, top, 0), at(w, w.length, top, 0), at(w, w.length, top, out), at(w, 0, top, out), paint(d, trim, top), UP);
    addQuad(d.soup, at(w, 0, top - height, 0), at(w, w.length, top - height, 0), at(w, w.length, top - height, out), at(w, 0, top - height, out), paint(d, trim, top), DOWN);
    if (style === 2 && d.plan.floors >= 2 && spend(d, 2))
        panel(d, w, [0, w.length], [d.plan.floorM - 0.06, d.plan.floorM + 0.06], 0.12, trim);
}
/** Escalier de secours en fer (New York) : un palier par étage sur deux travées, et la volée qui monte au suivant, en zigzag. */
const IRON = 0x1d1f21;
const LANDING_OUT_M = 1.1;
function fireEscape(d, w, a0, a1) {
    for (let floor = 1; floor < d.plan.floors; floor++) {
        if (!spend(d, 8))
            return;
        const y = floor * d.plan.floorM, iron = paint(d, IRON, y);
        addQuad(d.soup, at(w, a0, y, 0.05), at(w, a1, y, 0.05), at(w, a1, y, LANDING_OUT_M), at(w, a0, y, LANDING_OUT_M), iron, UP);
        addQuad(d.soup, at(w, a0, y - 0.08, LANDING_OUT_M), at(w, a1, y - 0.08, LANDING_OUT_M), at(w, a1, y, LANDING_OUT_M), at(w, a0, y, LANDING_OUT_M), iron, [w.nx, 0, w.nz]);
        panel(d, w, [a0, a1], [y + 0.85, y + 0.95], LANDING_OUT_M, IRON);
        const [from, to] = floor % 2 === 1 ? [a0 + 0.3, a1 - 0.3] : [a1 - 0.3, a0 + 0.3];
        if (floor + 1 < d.plan.floors)
            addQuad(d.soup, at(w, from, y, 0.3), at(w, to, y + d.plan.floorM, 0.3), at(w, to, y + d.plan.floorM, 0.9), at(w, from, y, 0.9), iron, UP);
    }
}
/** Tout un mur : corniche, porte, fenêtres, puis volets et balcons (ce qui manque de plafond tombe en dernier). */
export function addWall(d, w, withDoor) {
    const bays = Math.max(1, Math.floor(w.length / d.plan.bayM));
    const centres = Array.from({ length: bays }, (_, i) => ((i + 0.5) * w.length) / bays);
    const doorBay = withDoor ? Math.min(bays - 1, Math.floor(d.plan.doorSlot * bays)) : -1;
    cornice(d, w);
    if (doorBay >= 0)
        door(d, w, centres[doorBay]);
    const lit = [];
    for (let floor = 0; floor < d.plan.floors; floor++) {
        centres.forEach((centre, i) => {
            if (i !== doorBay || floor > 0)
                if (opening(d, w, centre, floor))
                    lit.push({ centre, floor });
        });
    }
    for (const { centre, floor } of lit)
        shutters(d, w, centre, floor);
    for (const { centre, floor } of lit)
        if (floor === 0)
            addAwning(d, w, centre);
    if (withDoor && d.plan.veranda)
        addVeranda(d, w);
    if (d.plan.azulejos)
        addAzulejos(d, w, centres);
    if (withDoor && d.plan.mashrabiya)
        addMashrabiya(d, w, centres[Math.floor(centres.length / 2)]);
    if (d.plan.fireEscape && bays >= 2)
        fireEscape(d, w, centres[0] - d.plan.bayM * 0.4, centres[1] + d.plan.bayM * 0.4);
    if (d.plan.floors >= 2 && d.plan.balcony > 0)
        centres.forEach((centre, i) => { if (d.plan.balcony === 2 || i % 2 === 0)
            balcony(d, w, centre); });
}
/** Un volume posé sur le toit plat (cheminée ou local technique) : quatre côtés et le dessus. */
export function addRoofBox(d, at2, size, rise, hex) {
    if (!spend(d, 10))
        return;
    const [x0, x1, z0, z1, y0, y1] = [at2.x - size / 2, at2.x + size / 2, at2.z - size / 2, at2.z + size / 2, d.heightM, d.heightM + rise];
    const colour = paint(d, hex, y1);
    addQuad(d.soup, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], colour, UP);
    const sides = [[[0, 0, -1], [x0, y0, z0], [x1, y0, z0]], [[0, 0, 1], [x1, y0, z1], [x0, y0, z1]], [[-1, 0, 0], [x0, y0, z1], [x0, y0, z0]], [[1, 0, 0], [x1, y0, z0], [x1, y0, z1]]];
    for (const [facing, a, b] of sides) {
        const shade = colour.clone().multiplyScalar(0.85);
        addTriangle(d.soup, a, b, [b[0], y1, b[2]], shade, facing);
        addTriangle(d.soup, a, [b[0], y1, b[2]], [a[0], y1, a[2]], shade, facing);
    }
}
