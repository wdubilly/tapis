// Les hauts-fonds (gen-10, recette `rivage` des régions) : le long du rivage de la mer, près du parcours, une bande d'eau claire
// qui se fond dans la teinte de la nappe à SHALLOW_M du bord, comme un lagon. Dans la nappe même : le clapot du shader s'y dessine.
import { Color } from "three";
import { distanceToLine } from "./tree-instances.js";
/** Largeur de la bande, distance au parcours au-delà de laquelle on ne la dessine pas, et sa hauteur au-dessus de la nappe. */
export const SHALLOW_M = 9;
export const SHALLOW_DISTANCE_M = 400;
const SHALLOW_LIFT_M = 0.004;
/** L'aire signée d'un contour (x, z) : positive, l'intérieur est à gauche du sens de parcours. */
export const signedArea = (ring) => ring.slice(1).reduce((sum, b, i) => sum + ring[i].x * b.z - b.x * ring[i].z, 0) / 2;
/** Un triangle tourné vers le haut, avec une couleur par sommet. */
function push(soup, points) {
    const [[a], [b], [c]] = points;
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    for (const [p, color] of up >= 0 ? points : [points[0], points[2], points[1]]) {
        soup.positions.push(...p);
        soup.normals.push(0, 1, 0);
        soup.colors.push(color.r, color.g, color.b);
    }
}
/**
 * La bande claire le long des contours de la mer (`seas`, à la hauteur `y`) : du bord, à la teinte `shallow`, vers l'intérieur,
 * à la teinte `deep` de la nappe. `keep(a, b)` écarte un côté (coupe de l'extrait) ; seuls comptent les côtés près du parcours.
 */
export function addShallows(soup, seas, route, y, deep, shallow, keep = () => true) {
    const [low, high] = [deep, new Color(shallow)];
    for (const ring of seas.map((w) => w.rings[0])) {
        const side = signedArea(ring) >= 0 ? 1 : -1;
        for (const [i, b] of ring.slice(1).entries()) {
            const a = ring[i];
            const length = Math.hypot(b.x - a.x, b.z - a.z);
            if (length === 0 || !keep(a, b) || distanceToLine({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, route.points) > SHALLOW_DISTANCE_M)
                continue;
            const [nx, nz] = [(side * -(b.z - a.z) / length) * SHALLOW_M, (side * (b.x - a.x) / length) * SHALLOW_M];
            const h = y + SHALLOW_LIFT_M;
            const [sa, sb, da, db] = [[a.x, h, a.z], [b.x, h, b.z], [a.x + nx, h, a.z + nz], [b.x + nx, h, b.z + nz]];
            push(soup, [[sa, high], [sb, high], [db, low]]);
            push(soup, [[sa, high], [db, low], [da, low]]);
        }
    }
}
