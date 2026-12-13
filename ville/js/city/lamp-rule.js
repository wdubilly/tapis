import { hash32, seededRandom } from "./facade-seed.js";
import { closest } from "./near-route.js";
import { MAX_GENERATED_LAMPS } from "./props.js";
import { widthOf } from "./roads.js";
/** Les voies traitées : les plus proches du parcours d'abord (les autres ne se verront pas pendant la marche). */
export const MAX_LAMP_ROADS = 400;
/** Distance minimale entre deux objets, en mètres. */
export const MIN_OBJECT_GAP_M = 2;
/** Largeur libre minimale entre le bord de la chaussée et la façade : en deçà, le trottoir est trop étroit pour un mât. */
export const MIN_SIDEWALK_M = 1.2;
/** Le mât est posé juste au-delà de la bordure. */
const KERB_OFFSET_M = 0.6;
/** Part de l'intervalle dont l'écart tiré de la graine le fait varier, dans les deux sens. */
export const SPACING_JITTER = 0.2;
/** Deux sommets de voies à moins de cette distance forment un carrefour. */
const JUNCTION_JOIN_M = 0.5;
/** Le mât de carrefour est posé à cette distance au-delà du bord de l'autre chaussée. */
const JUNCTION_CLEARANCE_M = 1.5;
/** Intervalle moyen entre deux mâts selon la classe de voie : voie passante, rue de quartier, ruelle ; les autres classes n'en ont pas. */
const SPACING_M = {
    trunk: 27.5, primary: 27.5, secondary: 27.5, tertiary: 27.5,
    residential: 37.5, unclassified: 37.5, living_street: 37.5,
    service: 17.5, pedestrian: 17.5,
};
export const spacingOf = (highway) => SPACING_M[highway.replace(/_link$/, "")];
/** La graine d'une voie : son identifiant OpenStreetMap ; sans identifiant (données anciennes), la position de son premier sommet. */
export function roadSeed(road) {
    if (road.id !== undefined)
        return hash32(road.id % 0x100000000) ^ hash32(Math.floor(road.id / 0x100000000) + 0x51ed270b);
    const p = road.points[0];
    return hash32(Math.round(p.x * 100)) ^ hash32(Math.round(p.z * 100) + 0x2c1b3c6d);
}
/** Les emplacements d'une voie, un mât tous les `spacing` ± l'écart tiré de la graine ; le côté se choisit une fois par tronçon. */
function candidates(road, spacing) {
    const seed = roadSeed(road);
    const random = seededRandom(seed);
    const gap = () => spacing * (1 + SPACING_JITTER * (2 * random() - 1));
    const half = widthOf(road.highway) / 2;
    const out = [];
    let next = random() * spacing;
    let walked = 0;
    for (const [i, b] of road.points.slice(1).entries()) {
        const a = road.points[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const [nx, nz] = [-(b.z - a.z) / length, (b.x - a.x) / length];
        // `sidewalk` ne dit qu'un seul côté : le mât y va ; sinon la graine du tronçon choisit.
        const side = road.sidewalk === "left" ? -1 : road.sidewalk === "right" ? 1 : hash32(seed + i * 0x9e3779b1) % 2 === 0 ? 1 : -1;
        for (; next < walked + length; next += gap()) {
            const t = (next - walked) / length;
            const on = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
            const at = (offset) => ({ x: on.x + nx * side * offset, z: on.z + nz * side * offset });
            // Le bras du mât (axe Z du modèle) se tend vers la chaussée.
            out.push({ road, at: at(half + KERB_OFFSET_M), kerb: at(half), yaw: Math.atan2(-nx * side, -nz * side) });
        }
        walked += length;
    }
    return out;
}
/** Distance d'un point à la ligne d'une voie. */
function distanceToRoad(p, road) {
    return Math.min(...road.points.slice(1).map((b, i) => {
        const a = road.points[i];
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const t = dx === 0 && dz === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
    }));
}
/** Vrai si le point est à moins d'une demi-chaussée d'une autre voie : le mât serait sur sa chaussée. */
export const onOtherRoad = (p, own, streets) => streets.some((r) => r !== own && distanceToRoad(p, r) < widthOf(r.highway) / 2);
/** Un mât par carrefour (sommet partagé par deux voies), au bord de la première voie, juste au-delà de la chaussée de l'autre. */
function junctionCandidates(streets) {
    const seen = new Set();
    const out = [];
    for (const road of streets) {
        for (const [k, p] of road.points.entries()) {
            const other = streets.find((r) => r !== road && r.points.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < JUNCTION_JOIN_M));
            const key = `${Math.round(p.x).toString()},${Math.round(p.z).toString()}`;
            if (other === undefined || seen.has(key))
                continue;
            seen.add(key);
            const q = (road.points[k + 1] ?? road.points[k - 1]);
            const length = Math.hypot(q.x - p.x, q.z - p.z) || 1;
            const [ux, uz] = [(q.x - p.x) / length, (q.z - p.z) / length];
            const along = widthOf(other.highway) / 2 + JUNCTION_CLEARANCE_M;
            const half = widthOf(road.highway) / 2;
            for (const side of [1, -1]) {
                const at = (offset) => ({ x: p.x + ux * along - uz * side * offset, z: p.z + uz * along + ux * side * offset });
                const yaw = Math.atan2(uz * side, -ux * side);
                if (!onOtherRoad(at(half + KERB_OFFSET_M), road, streets)) {
                    out.push({ road, at: at(half + KERB_OFFSET_M), kerb: at(half), yaw });
                    break;
                }
            }
        }
    }
    return out;
}
export const footprintOf = ({ footprint }) => {
    const xs = footprint.map((q) => q.x);
    const zs = footprint.map((q) => q.z);
    return { ring: footprint, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
};
/** Vrai si le point est dans l'emprise d'un bâtiment ou à moins de `r` mètres de l'un de ses murs. */
export function nearBuilding(p, buildings, r) {
    return buildings.some(({ ring, box: [x0, z0, x1, z1] }) => {
        if (p.x < x0 - r || p.x > x1 + r || p.z < z0 - r || p.z > z1 + r)
            return false;
        let inside = false;
        for (const [i, a] of ring.entries()) {
            const b = ring[(i + 1) % ring.length];
            if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x)
                inside = !inside;
            const [dx, dz] = [b.x - a.x, b.z - a.z];
            const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
            if (Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < r)
                return true;
        }
        return inside;
    });
}
/**
 * Les lampadaires produits. Quatre refus : l'emplacement tombe sur la chaussée d'une autre voie (à moins d'une demi-chaussée de son axe), ou tombe dans un bâtiment, ou le trottoir (de la bordure au mur) est trop
 * étroit — un mât à 0,6 m de la bordure dans une emprise a sa bordure à moins de MIN_SIDEWALK_M du mur, un seul test couvre les deux —,
 * ou un autre objet est à moins de MIN_OBJECT_GAP_M. Les objets du relevé occupent la place d'abord ; ils ne sont jamais écartés. Au plus MAX_GENERATED_LAMPS, les plus proches du parcours.
 */
export function generateLamps(roads, buildings, real, route) {
    const walls = buildings.map(footprintOf);
    const taken = real.map((p) => p.at);
    const lamps = [];
    const streets = roads.filter((r) => r.footway === undefined && spacingOf(r.highway) !== undefined);
    const near = closest(streets, route, MAX_LAMP_ROADS, (r) => r.points[0]);
    const wanted = [...near.flatMap((road) => candidates(road, spacingOf(road.highway))), ...junctionCandidates(near)];
    // Les plus proches du parcours d'abord, et on s'arrête au plafond : les autres ne seraient jamais dessinés (coût au chargement).
    for (const { road, at, kerb, yaw } of closest(wanted, route, wanted.length, (c) => c.at)) {
        if (lamps.length === MAX_GENERATED_LAMPS)
            break;
        if (onOtherRoad(at, road, near))
            continue;
        if (nearBuilding(kerb, walls, MIN_SIDEWALK_M))
            continue;
        if (taken.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < MIN_OBJECT_GAP_M))
            continue;
        taken.push(at);
        lamps.push({ kind: "lamp", at, source: "generated", yaw });
    }
    return lamps;
}
