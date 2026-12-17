// Le décor du parcours (APP-009) : les objets des recettes de mobilier que la région demande (`decor`, decor-style.js), posés
// de part et d'autre du chemin suivi, un tous les DECOR_SPACING_M / densité, en retrait du trottoir. Déterministe (graine
// tirée du parcours), jamais sur une chaussée, dans un bâtiment, sur le chemin ni contre un autre objet. Un seul maillage.
import { Group, Mesh } from "three";
import { skin } from "./skin.js";
import { mergeParts } from "./furniture.js";
import { hash32, seededRandom } from "./facade-seed.js";
import { footprintOf, nearBuilding, onOtherRoad } from "./lamp-rule.js";
import { PEDESTRIAN_WAYS } from "./roads.js";
import { toonMaterial } from "./toon.js";
import { distanceToLine } from "./tree-instances.js";
/** Plafond des objets posés, les premiers du parcours d'abord ; intervalle à la densité 1. */
export const MAX_DECOR = 250;
export const DECOR_SPACING_M = 22;
/** Retrait depuis l'axe du chemin (au-delà de son trottoir), plus un écart tiré ; dégagements du chemin, des murs, des objets. */
export const DECOR_OFFSET_M = 2.3;
const OFFSET_SPREAD_M = 1.6;
const ROUTE_CLEAR_M = 1.8;
const WALL_GAP_M = 0.6;
const GAP_M = 2.5;
/** Un nom tiré selon les poids, par un tirage dans [0, 1). */
export function pickWeighted(objets, r) {
    const total = objets.reduce((s, o) => s + o.poids, 0);
    let left = r * total;
    return (objets.find((o) => (left -= o.poids) < 0) ?? objets[objets.length - 1]).nom;
}
/** Les emplacements du décor ({ kind, x, z, yaw }), le long du parcours ; aucun sans objet ou à densité nulle. */
export function decorSpots(souq, decor) {
    if (decor.objets.length === 0 || decor.densite === 0)
        return [];
    const points = souq.route.points;
    const random = seededRandom(hash32(Math.round(points[0].x * 10)) ^ hash32(Math.round(points[0].z * 10) + 0x5eed));
    const streets = souq.roads.filter((r) => r.footway === undefined && !PEDESTRIAN_WAYS.has(r.highway.replace(/_link$/, "")));
    const walls = souq.buildings.map(footprintOf);
    const taken = souq.props.map((p) => p.at);
    const spacing = DECOR_SPACING_M / decor.densite;
    const kept = [];
    let next = spacing / 2;
    let walked = 0;
    for (const [i, b] of points.slice(1).entries()) {
        const a = points[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const [ux, uz] = length === 0 ? [1, 0] : [(b.x - a.x) / length, (b.z - a.z) / length];
        for (; next < walked + length && kept.length < MAX_DECOR; next += spacing) {
            const t = (next - walked) / length;
            const side = random() < 0.5 ? -1 : 1;
            const off = side * (DECOR_OFFSET_M + random() * OFFSET_SPREAD_M);
            const spot = { kind: pickWeighted(decor.objets, random()), x: a.x + (b.x - a.x) * t - uz * off, z: a.z + (b.z - a.z) * t + ux * off, yaw: Math.atan2(-uz, ux) + (random() - 0.5) * 0.6 };
            const crowded = [...taken, ...kept].some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < GAP_M);
            if (crowded || onOtherRoad(spot, null, streets) || nearBuilding(spot, walls, WALL_GAP_M) || distanceToLine(spot, points) < ROUTE_CLEAR_M)
                continue;
            kept.push(spot);
        }
        walked += length;
    }
    return kept;
}
/** Le décor de la ville en un seul maillage (un groupe vide s'il n'y en a pas) ; `userData.counts` dit combien de chaque objet. */
export function buildDecor(souq, decor) {
    const spots = decorSpots(souq, decor);
    const parts = spots.flatMap(({ kind, x, z, yaw }) => skin().furniture(kind).map((g) => g.rotateY(yaw).translate(x, 0, z)));
    // Sans objet, un groupe vide : le relief (drape.js) ne sait pas poser une géométrie sans sommets.
    const mesh = parts.length === 0 ? new Group() : new Mesh(mergeParts(parts), toonMaterial({ vertexColors: true }));
    mesh.name = "decor";
    mesh.userData["counts"] = Object.fromEntries(decor.objets.map((o) => [o.nom, spots.filter((s) => s.kind === o.nom).length]));
    return mesh;
}
