// Jardinières et buissons (gen-07), produits par code et réglés par la végétation de la région (`vegetation-region.js`) :
// jardinières au bord du trottoir des rues, buissons dans les jardins et les parcs de l'extrait. Un seul maillage coloré,
// déterministe (graines tirées des voies et des surfaces), jamais sur le parcours, dans un bâtiment ou sur une autre chaussée.
import { IcosahedronGeometry, Mesh } from "three";
import { partsAlong } from "./along-lines.js";
import { skin } from "./skin.js";
import { HEDGE_LENGTH_M, colored, mergeParts } from "./furniture.js";
import { hash32, seededRandom } from "./facade-seed.js";
import { footprintOf, nearBuilding, onOtherRoad, roadSeed } from "./lamp-rule.js";
import { closest } from "./near-route.js";
import { widthOf } from "./roads.js";
import { toonMaterial } from "./toon.js";
import { distanceToLine } from "./tree-instances.js";
/** Plafonds : les plus proches du parcours d'abord. */
export const MAX_PLANTERS = 120;
export const MAX_BUSHES = 160;
/** Intervalle entre deux jardinières d'une rue, et buissons par jardin, à la densité 1 de la recette. */
export const PLANTER_SPACING_M = 24;
export const BUSHES_PER_AREA = 3;
const STREETS = new Set(["primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "pedestrian"]);
/** Au-delà de la bordure ; dégagement du parcours et entre deux objets ; distance minimale au mur. */
const KERB_OFFSET_M = 0.9;
const ROUTE_CLEAR_M = 1.5;
const GAP_M = 2;
const WALL_GAP_M = 0.4;
/** Les emplacements des jardinières (avec leur cap, dans l'axe de la rue), au plus MAX_PLANTERS ; aucun à densité nulle. */
export function planterSpots(roads, buildings, props, route, density) {
    if (density === 0)
        return [];
    const walls = buildings.map(footprintOf);
    const streets = roads.filter((r) => r.footway === undefined && STREETS.has(r.highway.replace(/_link$/, "")));
    const spacing = PLANTER_SPACING_M / density;
    const wanted = [];
    for (const road of streets) {
        const seed = roadSeed(road) ^ 0x91a7;
        const random = seededRandom(seed);
        const half = widthOf(road.highway) / 2 + KERB_OFFSET_M;
        let next = random() * spacing;
        let walked = 0;
        for (const [i, b] of road.points.slice(1).entries()) {
            const a = road.points[i];
            const length = Math.hypot(b.x - a.x, b.z - a.z);
            const side = hash32(seed + i * 0x9e3779b1) % 2 === 0 ? -1 : 1;
            for (; next < walked + length; next += spacing) {
                const t = (next - walked) / length;
                const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length];
                wanted.push({ x: a.x + (b.x - a.x) * t - uz * side * half, z: a.z + (b.z - a.z) * t + ux * side * half, yaw: Math.atan2(-uz, ux) });
            }
            walked += length;
        }
    }
    const kept = [];
    const taken = props.map((p) => p.at);
    for (const at of closest(wanted, route, wanted.length, (p) => p)) {
        if (kept.length === MAX_PLANTERS)
            break;
        const crowded = [...taken, ...kept].some((o) => Math.hypot(o.x - at.x, o.z - at.z) < GAP_M);
        if (crowded || onOtherRoad(at, { highway: "", points: [] }, streets) || nearBuilding(at, walls, WALL_GAP_M) || distanceToLine(at, route.points) < ROUTE_CLEAR_M)
            continue;
        kept.push(at);
    }
    return kept;
}
/** Les buissons : quelques-uns par jardin, parc ou pelouse (ni dans les bois, ni sur les plages), tirés dans la surface, au plus MAX_BUSHES. */
export function bushSpots(areas, route, density) {
    const per = Math.round(BUSHES_PER_AREA * density);
    const spots = [];
    for (const area of closest(areas.filter((a) => !["wood", "beach", "vineyard"].includes(a.kind) && a.ring.length >= 4), route, per === 0 ? 0 : MAX_BUSHES, (a) => a.ring[0])) {
        const ring = footprintOf({ footprint: area.ring.slice(0, -1) });
        const [x0, z0, x1, z1] = ring.box;
        const random = seededRandom(hash32(Math.imul(Math.round(area.ring[0].x * 10), 73856093) ^ Math.round(area.ring[0].z * 10)));
        for (let found = 0, tries = 0; found < per && tries < per * 6; tries++) {
            const p = { x: x0 + (x1 - x0) * random(), z: z0 + (z1 - z0) * random() };
            if (!nearBuilding(p, [ring], 0) || distanceToLine(p, route.points) < ROUTE_CLEAR_M)
                continue;
            spots.push(p);
            found++;
        }
    }
    return spots.slice(0, MAX_BUSHES);
}
/** Une jardinière (modèle de l'habillage : celle du pack Kenney Suburban, garnie de buissons), dans l'axe de la rue. */
const planterParts = ({ x, z, yaw }) => skin().furniture("planter").map((g) => g.rotateY(yaw).translate(x, 0, z));
/** Une section de haie taillée (furniture.js) tous les HEDGE_STEP_M ; une section de clôture tous les FENCE_STEP_M. */
export const HEDGE_STEP_M = HEDGE_LENGTH_M;
export const HEDGE_DEPTH = 1;
export const FENCE_STEP_M = 2.46;
/** Un buisson : une boule aplatie, de taille tirée de sa position. */
const bushPart = ({ x, z }) => colored(new IcosahedronGeometry(0.45 + (hash32(Math.round(x * 10) ^ Math.round(z * 10)) % 30) / 100, 0), 0x467f33).scale(1, 0.75, 1).translate(x, 0.3, z);
/** Jardinières, buissons, haies et clôtures de la ville en un seul maillage ; `userData` dit combien de chacun. */
export function buildPlanters(souq, vegetation) {
    const planters = planterSpots(souq.roads, souq.buildings, souq.props, souq.route, vegetation.jardinieres);
    const bushes = bushSpots(souq.areas, souq.route, vegetation.buissons);
    const hedges = partsAlong(souq.hedges ?? [], "hedge", HEDGE_STEP_M, souq.route, HEDGE_DEPTH);
    const fences = partsAlong(souq.fences ?? [], "fence", FENCE_STEP_M, souq.route);
    const mesh = new Mesh(mergeParts([...planters.flatMap(planterParts), ...bushes.map(bushPart), ...hedges, ...fences]), toonMaterial({ vertexColors: true }));
    mesh.name = "jardinieres";
    mesh.userData["counts"] = { jardinieres: planters.length, buissons: bushes.length, haies: hedges.length, clotures: fences.length };
    return mesh;
}
