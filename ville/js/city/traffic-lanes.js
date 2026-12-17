import { footprintOf, nearBuilding, roadSeed } from "./lamp-rule.js";
import { widthOf } from "./roads.js";
import { quietFactor } from "./traffic-quiet.js";
/** Pas d'échantillonnage du test des bâtiments, longueur minimale d'un tronçon gardé, marge aux murs. */
export const SAMPLE_M = 2;
export const MIN_RUN_M = 12;
export const WALL_MARGIN_M = 0.3;
/** Écarts latéraux testés (mètres) : un piéton qui s'écarte pour te croiser ne doit pas entrer dans un mur ; `room` du trajet, le plus grand qui laisse encore WALL_MARGIN_M. */
export const ROOM_STEPS_M = [0.4, 0.8, 1.2];
/** Écart du trottoir au bord de la chaussée, demi-largeur d'une voie de circulation au plus. */
export const SIDEWALK_OFFSET_M = 1;
export const MAX_HALF_LANE_M = 1.75;
/** La polyligne décalée de `offset` mètres sur sa droite (sens des points). */
export function offsetLine(points, offset) {
    return points.map((p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];
        const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        // Repère local : x vers l'est, z vers le sud ; la droite d'une direction (dx, dz) est (-dz, dx).
        return { x: p.x - ((b.z - a.z) / len) * offset, z: p.z + ((b.x - a.x) / len) * offset };
    });
}
/** Les trajets bruts d'une voie, avant le retrait des bâtiments. */
export function roadLanes(road, catalogue, region) {
    const seed = roadSeed(road);
    const half = widthOf(road.highway) / 2;
    const lanes = [];
    const add = (lieu, points, bothWays, factor = 1) => {
        lanes.push({ lieu, points, seed: (seed + lanes.length * 0x9e3779b9) >>> 0, bothWays, factor });
    };
    if (road.footway === "crossing")
        return lanes;
    if (road.footway === "sidewalk") {
        add("trottoir", [...road.points], true);
        return lanes;
    }
    if (catalogue.lieux.chaussee.includes(road.highway)) {
        const reversed = [...road.points].reverse();
        if (road.oneway)
            add("chaussee", road.oneway === "forward" ? [...road.points] : reversed, false, road.lanes ?? 1);
        else {
            // Double sens : chaque sens roule du côté de conduite de la région.
            const side = (region.conduite === "droite" ? 1 : -1) * Math.min(half / 2, MAX_HALF_LANE_M);
            const perWay = Math.max(1, Math.round((road.lanes ?? 2) / 2));
            add("chaussee", offsetLine(road.points, side), false, perWay);
            add("chaussee", offsetLine(reversed, side), false, perWay);
        }
    }
    if (road.sidewalk === "both" || road.sidewalk === "right")
        add("trottoir", offsetLine(road.points, half + SIDEWALK_OFFSET_M), true);
    if (road.sidewalk === "both" || road.sidewalk === "left")
        add("trottoir", offsetLine(road.points, -(half + SIDEWALK_OFFSET_M)), true);
    if (catalogue.lieux["voie-pietonne"].includes(road.highway))
        add("voie-pietonne", [...road.points], true);
    return lanes;
}
/** Points de la polyligne tous les `SAMPLE_M` mètres (extrémités comprises). */
export function resample(points) {
    const out = [points[0]];
    let carried = 0;
    for (let i = 1; i < points.length; i += 1) {
        const a = points[i - 1];
        const b = points[i];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        let at = SAMPLE_M - carried;
        for (; at < len; at += SAMPLE_M)
            out.push({ x: a.x + ((b.x - a.x) * at) / len, z: a.z + ((b.z - a.z) * at) / len });
        carried = len - (at - SAMPLE_M);
    }
    const last = points[points.length - 1];
    const end = out[out.length - 1];
    if (end.x !== last.x || end.z !== last.z)
        out.push(last);
    return out;
}
const lengthOf = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.z - points[i].z), 0);
/** La place libre de part et d'autre du trajet : le plus grand des ROOM_STEPS_M sans mur à ce écart plus la marge (0 si même le plus petit gêne). */
const roomOf = (points, near) => ROOM_STEPS_M.reduce((room, r) => (points.every((p) => !nearBuilding(p, near(p), WALL_MARGIN_M + r)) ? r : room), 0);
/** Le trajet coupé aux bâtiments : les tronçons hors de toute emprise, d'au moins MIN_RUN_M. */
export function clearRuns(lane, buildings) {
    // `buildings` : une liste d'emprises, ou une grille qui donne celles d'un point (gridOf).
    const near = Array.isArray(buildings) ? () => buildings : buildings;
    const runs = [[]];
    for (const p of resample(lane.points)) {
        if (nearBuilding(p, near(p), WALL_MARGIN_M))
            runs.push([]);
        else
            runs[runs.length - 1].push(p);
    }
    return runs
        .filter((run) => run.length >= 2 && lengthOf(run) >= MIN_RUN_M)
        .map((points, i) => ({ ...lane, points, room: roomOf(points, near), seed: (lane.seed + i * 0x85ebca6b) >>> 0 }));
}
/** Côté d'une case de la grille des bâtiments. */
export const GRID_M = 40;
const REACH_M = WALL_MARGIN_M + Math.max(...ROOM_STEPS_M);
/** La grille des emprises : pour un point, celles qui touchent sa case (élargies de la marge aux murs). */
export function gridOf(footprints) {
    const cells = new Map();
    const key = (i, j) => `${i},${j}`;
    for (const f of footprints) {
        const [x0, z0, x1, z1] = f.box;
        for (let i = Math.floor((x0 - REACH_M) / GRID_M); i <= Math.floor((x1 + REACH_M) / GRID_M); i += 1)
            for (let j = Math.floor((z0 - REACH_M) / GRID_M); j <= Math.floor((z1 + REACH_M) / GRID_M); j += 1)
                cells.set(key(i, j), [...(cells.get(key(i, j)) ?? []), f]);
    }
    return (p) => cells.get(key(Math.floor(p.x / GRID_M), Math.floor(p.z / GRID_M))) ?? [];
}
/** Tous les trajets de la ville, coupés aux bâtiments. */
export function trafficLanes(roads, buildings, catalogue, region) {
    const grid = gridOf(buildings.map(footprintOf));
    return roads.flatMap((road) => {
        const lanes = roadLanes(road, catalogue, region);
        const quiet = lanes.some((l) => l.lieu === "chaussee") ? quietFactor(road.highway, resample(road.points), buildings.length > 0 ? grid : undefined) : 1;
        return lanes.map((l) => (l.lieu === "chaussee" ? { ...l, factor: l.factor * quiet } : l));
    }).flatMap((lane) => clearRuns(lane, grid));
}
export { lengthOf as laneLengthOf };
