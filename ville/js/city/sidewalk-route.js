// Le parcours suivi sur le trottoir : la boucle relevée suit l'axe des voies ; on la décale juste au-delà de la chaussée, du
// côté où l'on roule dans la région (la file la plus proche va dans le sens de la marche : on ne marche pas face aux voitures).
// Là où la boucle longe une voie sans être dessus (trottoir relevé à part) ou remonte un sens unique, elle peut venir face aux
// voitures : si c'est le cas le plus souvent, on la parcourt dans l'autre sens. Rue piétonne ou souk : au milieu. Jamais dans un mur.
import { createPath } from "../route/path.js";
import { footprintOf, nearBuilding } from "./lamp-rule.js";
import { widthOf } from "./roads.js";
import { resample } from "./traffic-lanes.js";
import { crossAtZebras } from "./crossings.js";
/** Écart de l'axe du trottoir au bord de la chaussée ; distance au-delà de laquelle aucune voie ne porte le parcours. */
export const KERB_TO_WALK_M = 1.2;
export const ROAD_SNAP_M = 4;
/** Distance jusqu'où une voie longée compte pour le sens de la boucle (un trottoir relevé à part, au-delà de la chaussée). */
export const BESIDE_M = 14;
/** Demi-fenêtre (en points, tous les deux mètres) qui adoucit le passage d'une voie à l'autre. */
export const SMOOTH_POINTS = 6;
/** Marge aux murs : le pas du marcheur ne frôle pas une façade. */
export const WALL_GAP_M = 0.6;
function closestOn(p, a, b) {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const t = dx === 0 && dz === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
    return { x: a.x + dx * t, z: a.z + dz * t };
}
/** La voie à voitures la plus proche du point (à moins de `within` mètres) : le tronçon, le point le plus proche, la distance. */
export function roadUnder(p, roads, cars, within = ROAD_SNAP_M) {
    let best, bestD = within;
    for (const road of roads.filter((r) => cars.includes(r.highway) && r.footway === undefined)) {
        for (let i = 1; i < road.points.length; i += 1) {
            const at = closestOn(p, road.points[i - 1], road.points[i]);
            const d = Math.hypot(at.x - p.x, at.z - p.z);
            if (d < bestD)
                [best, bestD] = [{ road, a: road.points[i - 1], b: road.points[i], at, d }, d];
        }
    }
    return best;
}
/** L'écart voulu au point : la demi-chaussée plus le trottoir, ou zéro sans chaussée. */
export const wantedOffset = (under) => (under === undefined ? 0 : widthOf(under.road.highway) / 2 + KERB_TO_WALK_M);
/**
 * Chaque point : +1 si les voitures les plus proches viennent en face, -1 si elles vont dans le sens de la marche, 0 si on ne sait
 * pas (aucune voie, ou une voie à double sens sous les pieds : le décalage du côté de conduite y pourvoit). `side` : 1 à droite.
 */
export function facing(axis, nears, side) {
    return nears.map((u, i) => {
        if (u === undefined)
            return 0;
        const r = rightOf(axis, i);
        if (u.road.oneway !== undefined)
            return -Math.sign(r.z * (u.b.x - u.a.x) - r.x * (u.b.z - u.a.z)) * (u.road.oneway === "forward" ? 1 : -1);
        if (u.d < ROAD_SNAP_M)
            return 0;
        // Voie longée à double sens : elle est du côté de conduite, sa file proche vient donc en face.
        return Math.sign(((u.at.x - axis[i].x) * r.x + (u.at.z - axis[i].z) * r.z) * side);
    });
}
/** La boucle parcourue dans l'autre sens, depuis le même départ (refermée : l'arrivée reste le départ). */
export const reversedLoop = (items, closed) => (closed ? [...items].reverse() : [items[0], ...items.slice(1).reverse()]);
/** Moyenne glissante, refermée sur elle-même pour une boucle. */
export function smooth(values, half, loop) {
    const n = values.length;
    return values.map((_, i) => {
        let sum = 0;
        for (let k = i - half; k <= i + half; k += 1)
            sum += values[loop ? ((k % n) + n) % n : Math.max(0, Math.min(n - 1, k))];
        return sum / (2 * half + 1);
    });
}
/** La droite de la marche en chaque point (x vers l'est, z vers le sud : la droite de (dx, dz) est (-dz, dx)). */
function rightOf(points, i) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: -(b.z - a.z) / len, z: (b.x - a.x) / len };
}
/** Écarts essayés, dans l'ordre : le trottoir du côté de conduite (en serrant vers la bordure), puis celui d'en face, puis l'axe. */
export const TRIES = [1, 0.8, -1, -0.8, 0];
/** L'écart retenu en chaque point : le premier essai dont le pas ne frôle aucun mur. */
export function clearOffsets(points, offsets, walls) {
    return points.map((p, i) => {
        const r = rightOf(points, i);
        const fits = (o) => o === 0 || !nearBuilding({ x: p.x + r.x * o, z: p.z + r.z * o }, walls, WALL_GAP_M);
        return TRIES.map((k) => k * offsets[i]).find(fits);
    });
}
/** Au-delà de cet écart à l'axe, le pas est sur un trottoir qui borde la chaussée : il se dessine en relief. */
export const KERB_MIN_OFFSET_M = 2;
/** Les points décalés, chacun de son écart, sur la droite de la marche (un écart négatif : sur sa gauche). */
export const shifted = (points, offsets) => points.map((p, i) => {
    const r = rightOf(points, i);
    return { x: p.x + r.x * offsets[i], z: p.z + r.z * offsets[i], ...(Math.abs(offsets[i]) > KERB_MIN_OFFSET_M ? { kerb: true } : {}) };
});
/** Écart toléré quand on fusionne des points presque alignés : le tracé ne change pas à l'œil, il a bien moins de points. */
export const SIMPLIFY_M = 0.15;
/** Distance de p à la droite (a, b). */
const offLine = (p, a, b) => {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const len = Math.hypot(dx, dz);
    return len === 0 ? Math.hypot(p.x - a.x, p.z - a.z) : Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / len;
};
/**
 * Le tracé allégé (Douglas-Peucker) : les règles qui mesurent la distance au parcours (lampadaires, arbres, mobilier)
 * parcourent ses points ; un point tous les 2 m les rendait lentes. Les extrémités sont gardées.
 */
export function simplify(points, tolerance = SIMPLIFY_M) {
    const keep = new Uint8Array(points.length);
    keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length > 0) {
        const [from, to] = stack.pop();
        let [far, farD] = [-1, tolerance];
        for (let i = from + 1; i < to; i += 1) {
            const d = offLine(points[i], points[from], points[to]);
            if (d > farD)
                [far, farD] = [i, d];
        }
        if (far >= 0) {
            keep[far] = 1;
            stack.push([from, far], [far, to]);
        }
    }
    return points.filter((_, i) => keep[i] === 1);
}
/** Retire les points qui feraient reculer (l'intérieur d'un virage, où les décalages se croisent). */
export function forwardOnly(points, axis) {
    const out = [points[0]];
    for (let i = 1; i < points.length; i += 1) {
        const prev = out[out.length - 1];
        const [ax, az] = [axis[i].x - axis[i - 1].x, axis[i].z - axis[i - 1].z];
        if ((points[i].x - prev.x) * ax + (points[i].z - prev.z) * az > 0)
            out.push(points[i]);
    }
    return out;
}
/**
 * Le parcours sur le trottoir, à partir de la boucle relevée sur l'axe des voies. `drive` : le côté de conduite de la
 * région (`droite` ou `gauche`) et les classes de voie où roulent les voitures (`chaussee` du catalogue des figurants).
 */
export function sidewalkRoute(route, roads, buildings, drive) {
    const side = drive.conduite === "droite" ? 1 : -1;
    let axis = resample(route.points);
    const [first, last] = [axis[0], axis[axis.length - 1]];
    const closed = first.x === last.x && first.z === last.z;
    let nears = axis.map((p) => roadUnder(p, roads, drive.chaussee, BESIDE_M));
    if (route.loop && facing(axis, nears, side).reduce((a, b) => a + b, 0) > 0)
        [axis, nears] = [reversedLoop(axis, closed), reversedLoop(nears, closed)];
    const unders = nears.map((u) => (u !== undefined && u.d < ROAD_SNAP_M ? u : undefined));
    const wanted = unders.map((u) => side * wantedOffset(u));
    const clear = clearOffsets(axis, wanted, buildings.map(footprintOf));
    // Changer de trottoir se fait sur un passage piéton, droit, et non en biais au fil du lissage (crossings.js).
    const zebras = roads.filter((r) => r.footway === "crossing");
    const offsets = crossAtZebras(smooth(clear, SMOOTH_POINTS, route.loop), clear, axis, zebras, route.loop, SMOOTH_POINTS);
    const walked = shifted(axis, offsets);
    // Boucle fermée : l'arrivée retombe exactement sur le départ décalé, sans saut d'un tour à l'autre.
    if (route.loop && closed)
        walked[walked.length - 1] = walked[0];
    return createPath(simplify(forwardOnly(walked, axis)), route.loop);
}
