import { footprintOf, nearBuilding, roadSeed } from "./lamp-rule.js";
import { widthOf } from "./roads.js";
/** Pas d'échantillonnage du test des bâtiments, longueur minimale d'un tronçon gardé, marge aux murs. */
export const SAMPLE_M = 2;
export const MIN_RUN_M = 12;
export const WALL_MARGIN_M = 0.3;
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
/** Le trajet coupé aux bâtiments : les tronçons hors de toute emprise, d'au moins MIN_RUN_M. */
export function clearRuns(lane, buildings) {
    const runs = [[]];
    for (const p of resample(lane.points)) {
        if (nearBuilding(p, buildings, WALL_MARGIN_M))
            runs.push([]);
        else
            runs[runs.length - 1].push(p);
    }
    return runs
        .filter((run) => run.length >= 2 && lengthOf(run) >= MIN_RUN_M)
        .map((points, i) => ({ ...lane, points, seed: (lane.seed + i * 0x85ebca6b) >>> 0 }));
}
/** Tous les trajets de la ville, coupés aux bâtiments. */
export function trafficLanes(roads, buildings, catalogue, region) {
    const footprints = buildings.map(footprintOf);
    return roads.flatMap((road) => roadLanes(road, catalogue, region)).flatMap((lane) => clearRuns(lane, footprints));
}
export { lengthOf as laneLengthOf };
