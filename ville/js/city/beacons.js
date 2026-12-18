// Les gyrophares des véhicules de service clignotent : les sommets des feux, reconnus à leur couleur (service-cars.js), s'allument tour à
// tour à gauche puis à droite, BLINK_HZ fois par seconde de chaque côté ; éteints, ils gardent DIM de leur couleur. Les véhicules d'un même
// modèle partagent sa géométrie (InstancedMesh) : ils clignotent ensemble, et les couleurs ne changent qu'à chaque bascule.
import { Color } from "three";
import { BEACON_COLORS } from "./service-cars.js";
export const BLINK_HZ = 2;
export const DIM = 0.15;
const LIT = BEACON_COLORS.map((hex) => new Color(hex));
const same = (a, b) => Math.abs(a - b) < 1e-4;
/** Les sommets des feux d'une géométrie : leur place, leur couleur allumée et leur côté (x < 0 : gauche). Sans couleurs par sommet : aucun. */
export function beaconsOf(geometry) {
    const color = geometry.getAttribute("color"), position = geometry.getAttribute("position"), found = [];
    for (let i = 0; i < (color?.count ?? 0); i += 1) {
        const lit = LIT.find((c) => same(c.r, color.getX(i)) && same(c.g, color.getY(i)) && same(c.b, color.getZ(i)));
        if (lit)
            found.push({ i, lit, left: position.getX(i) < 0 });
    }
    return found;
}
/** Le côté allumé à l'instant `t` (s) : la gauche d'abord. */
export const leftOn = (t) => Math.floor(t * BLINK_HZ * 2) % 2 === 0;
/** La fonction qui fait clignoter les feux de `geometry` à l'instant `t` ; rien sans feux. */
export function blinker(geometry) {
    const beacons = beaconsOf(geometry), color = geometry.getAttribute("color");
    let shown;
    return (t) => {
        const left = leftOn(t);
        if (!beacons.length || left === shown)
            return;
        shown = left;
        for (const b of beacons) {
            const k = b.left === left ? 1 : DIM;
            color.setXYZ(b.i, b.lit.r * k, b.lit.g * k, b.lit.b * k);
        }
        color.needsUpdate = true;
    };
}
