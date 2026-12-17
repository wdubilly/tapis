// La forêt que traverse le parcours (gen-15) : OpenStreetMap ne note que le contour d'un bois, pas ses arbres. Des arbres faits par
// code (chênes verts et pins parasols, une trentaine de triangles chacun) sont plantés de part et d'autre du parcours, là où il
// passe dans un bois, sur trois rangs, en deux maillages instanciés : beaucoup d'arbres pour presque rien à dessiner.
import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { colored } from "./furniture.js";
import { seededRandom } from "./facade-seed.js";
import { widthOf } from "./roads.js";
/** Plafond des arbres de forêt (le profil le réduit) ; pas le long du parcours, et rangs de part et d'autre (m). */
export const MAX_FOREST_TREES = 900;
export const FOREST_STEP_M = 7;
export const FOREST_ROWS_M = [4, 10, 17];
/** Écart au hasard, le long du parcours et en travers (m), et place laissée au chemin. */
const JITTER_M = 2.5;
export const PATH_CLEAR_M = 2.5;
/** Hors des autres voies : leur demi-largeur, plus cette marge (m). */
export const ROAD_CLEAR_M = 1.5;
const CELL_M = 20;
const inside = (p, ring) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = [ring[i], ring[j]];
        if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x)
            c = !c;
    }
    return c;
};
const toLine = (p, a, b) => {
    const [dx, dz] = [b.x - a.x, b.z - a.z], l = dx * dx + dz * dz;
    const t = l === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l));
    return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
};
/** Le test « hors de toute voie » : le parcours entier (il repasse parfois au même endroit) et les voies de l'extrait, rangés par cases. */
export function clearOfWays(route, roads) {
    const cells = new Map(), key = (i, j) => `${String(i)},${String(j)}`;
    const add = (a, b, margin) => {
        const [i0, i1] = [Math.floor((Math.min(a.x, b.x) - margin) / CELL_M), Math.floor((Math.max(a.x, b.x) + margin) / CELL_M)];
        const [j0, j1] = [Math.floor((Math.min(a.z, b.z) - margin) / CELL_M), Math.floor((Math.max(a.z, b.z) + margin) / CELL_M)];
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells.set(key(i, j), [...(cells.get(key(i, j)) ?? []), { a, b, margin }]);
    };
    const lines = [{ points: route.points, margin: PATH_CLEAR_M }, ...roads.map((r) => ({ points: r.points, margin: widthOf(r.highway) / 2 + ROAD_CLEAR_M }))];
    for (const { points, margin } of lines) for (let k = 1; k < points.length; k++) add(points[k - 1], points[k], margin);
    return (p) => (cells.get(key(Math.floor(p.x / CELL_M), Math.floor(p.z / CELL_M))) ?? []).every((s) => toLine(p, s.a, s.b) >= s.margin);
}
/**
 * Les pieds des arbres de forêt : de part et d'autre du parcours, là où il passe dans un bois, chacun dans un bois et hors du
 * parcours comme des autres voies ; au-delà du plafond, un sur deux, un sur trois… pour que toute la traversée en garde. Déterministe.
 */
export function forestSpots(areas, route, max = MAX_FOREST_TREES, roads = []) {
    const woods = areas.filter((a) => a.kind === "wood" && a.ring.length >= 4).map((a) => a.ring);
    if (woods.length === 0 || max <= 0) return [];
    const random = seededRandom(0xf0e57), pts = route.points, spots = [];
    const inWood = (p) => woods.some((r) => inside(p, r));
    const clear = clearOfWays(route, roads);
    for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len === 0) continue;
        const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
        for (let s = random() * FOREST_STEP_M; s < len; s += FOREST_STEP_M) {
            const on = { x: a.x + ux * s, z: a.z + uz * s };
            if (!inWood(on)) continue;
            for (const side of [-1, 1]) for (const row of FOREST_ROWS_M) {
                const along = (random() * 2 - 1) * JITTER_M, across = row + (random() * 2 - 1) * JITTER_M;
                const p = { x: on.x + ux * along - uz * across * side, z: on.z + uz * along + ux * across * side };
                if (inWood(p) && clear(p)) spots.push({ at: p, size: 0.75 + random() * 0.6, turn: random() * Math.PI * 2, pine: random() < 0.4 });
            }
        }
    }
    return thinned(spots, max);
}
/** Au plus `max` pieds, pris un sur deux, un sur trois… pour que toute la traversée en garde. */
export const thinned = (spots, max) => { const every = Math.max(1, Math.ceil(spots.length / max)); return spots.filter((_, k) => k % every === 0).slice(0, max); };
/** Un chêne vert : tronc court, couronne ronde et sombre. */
export const oakModel = () => mergeGeometries([colored(new CylinderGeometry(0.18, 0.26, 2.2, 5), 0x5b4026, 0, 1.1, 0), colored(new DodecahedronGeometry(2, 0), 0x3d5e2e, 0, 3.6, 0)]);
/** Un pin parasol : tronc haut, couronne plate en parasol. */
export const pineModel = () => mergeGeometries([colored(new CylinderGeometry(0.16, 0.24, 5, 5), 0x6a4a2c, 0, 2.5, 0), colored(new ConeGeometry(2.8, 1.6, 7), 0x4a6b33, 0, 5.6, 0)]);
const UP = new Vector3(0, 1, 0);
function instances(model, spots, name) {
    const mesh = new InstancedMesh(model, new MeshLambertMaterial({ vertexColors: true }), Math.max(1, spots.length));
    mesh.count = spots.length;
    for (const [k, s] of spots.entries())
        mesh.setMatrixAt(k, new Matrix4().compose(new Vector3(s.at.x, 0, s.at.z), new Quaternion().setFromAxisAngle(UP, s.turn), new Vector3(s.size, s.size, s.size)));
    mesh.name = name;
    return mesh;
}
/** La forêt en deux maillages instanciés (chênes, pins) ; `userData.spots` : les pieds, pour les ombres de contact. */
export function buildForest(spots) {
    const forest = new Group();
    forest.name = "foret";
    forest.add(instances(oakModel(), spots.filter((s) => !s.pine), "chenes"), instances(pineModel(), spots.filter((s) => s.pine), "pins"));
    forest.userData["spots"] = spots.map((s) => ({ at: s.at, kind: "tree" }));
    return forest;
}
