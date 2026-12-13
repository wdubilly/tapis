// Les repères de la ville (gen-09, APP-008) : un bâtiment ou un point que l'extrait OpenStreetMap dit être un lieu de culte, une tour, un fort, une fontaine… reçoit
// une forme par règle (`landmark-shapes.js`), réglée par la région (recette, champ `reperes`). Un seul maillage, les plus proches
// du parcours d'abord ; sans forme ni place, le bâtiment garde son extrusion.
import { Mesh, ShapeUtils, Vector2 } from "three";
import { toneIndex } from "./buildings.js";
import { wallsOf } from "./facades.js";
import { mergeParts } from "./furniture.js";
import { nearBuilding, footprintOf } from "./lamp-rule.js";
import * as shape from "./landmark-shapes.js";
import { closest } from "./near-route.js";
import { toonMaterial } from "./toon.js";
import { distanceToLine } from "./tree-instances.js";
/** Plafonds : repères dessinés, et distance au parcours au-delà de laquelle murs et créneaux ne sont plus détaillés. */
export const MAX_LANDMARKS = 80;
export const DETAIL_DISTANCE_M = 120;
const MAX_DOME_M = 9;
/** Un minaret ajouté par la règle : seulement si l'extrait n'en relève aucun si près de la mosquée. */
export const MINARET_SEARCH_M = 70;
/** Un repère posé sur la rue : jamais à moins de cette distance du parcours. */
const ROUTE_CLEAR_M = 2.5;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Le plus petit écart d'un point aux murs d'un contour. */
const insetOf = (p, ring) => distanceToLine(p, ring);
/** Le cœur d'un contour et la place autour de lui : le centre de gravité s'il est dedans, sinon celui du plus grand triangle. */
export function heartOf(footprint) {
    const ring = footprint.slice(0, -1);
    const mean = (points) => ({ x: points.reduce((s, p) => s + p.x, 0) / points.length, z: points.reduce((s, p) => s + p.z, 0) / points.length });
    const size = ([a, b, c]) => Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z));
    let at = mean(ring);
    if (!nearBuilding(at, [footprintOf({ footprint })], 0)) {
        const triangles = ShapeUtils.triangulateShape(ring.map((p) => new Vector2(p.x, p.z)), []).map((t) => t.map((i) => ring[i]));
        at = mean(triangles.reduce((a, b) => (size(b) > size(a) ? b : a)));
    }
    return { at, room: insetOf(at, footprint) };
}
const moved = (parts, { x, z }, y = 0) => parts.map((g) => g.translate(x, y, z));
/** La teinte d'un mur, la même que son bâtiment : relevée, sinon tirée de la palette de la ville. */
const wallHex = (b, tones) => b.wall ?? tones[toneIndex(b, tones.length)];
/** Les formes posées sur un bâtiment repère. */
function onBuilding(b, ctx) {
    const { at, room } = heartOf(b.footprint);
    const top = b.heightM;
    const r = Math.min(MAX_DOME_M, Math.max(0.8, room * 0.85));
    const near = distanceToLine(at, ctx.route.points) < DETAIL_DISTANCE_M;
    const walls = near ? wallsOf(b.footprint, ctx.route) : [];
    const windows = walls.flatMap((w) => shape.tallWindows(w, top));
    const crest = walls.flatMap((w) => shape.battlements(w, top, wallHex(b, ctx.tones)));
    const forms = {
        mosquee: () => {
            const alone = !ctx.minarets.some((m) => distance(m, at) < MINARET_SEARCH_M);
            const corner = b.footprint[0];
            const t = Math.min(1, 1.2 / Math.max(distance(at, corner), 0.1));
            const spot = { x: corner.x + (at.x - corner.x) * t, z: corner.z + (at.z - corner.z) * t };
            return [...moved(shape.mosqueDome(r), at, top), ...(alone ? moved(shape.minaret(0.9, top + 12), spot) : []), ...windows];
        },
        eglise: () => {
            const domed = ctx.reperes.eglise === "coupole";
            return [...moved(domed ? shape.churchDome(Math.min(r, 6)) : shape.belfry(Math.min(r, 2.5), 14), at, top), ...windows];
        },
        temple: () => [...moved(shape.shikhara(Math.min(r, 3), 3 + Math.min(r, 3) * 1.8), at, top), ...windows],
        minaret: () => moved(shape.minaretTop(Math.min(r, 3), 6, 0), at, top),
        clocher: () => moved(shape.belfry(Math.min(r, 3), 8), at, top),
        "tour-fort": () => crest,
        fort: () => crest,
        treillis: () => moved(shape.lattice(Math.max(1.5, room), top), at),
        obelisque: () => moved(shape.obelisk(Math.max(0.6, Math.min(room, 2)), top), at),
    };
    return forms[b.landmark]?.() ?? [];
}
/** Les formes d'un repère noté en un point (fontaine, mât, oratoire) ; rien s'il tombe sur le parcours ou contre un mur. */
function standing(l, ctx) {
    if (distanceToLine(l.at, ctx.route.points) < ROUTE_CLEAR_M + l.radiusM || nearBuilding(l.at, ctx.walls, l.radiusM / 2))
        return [];
    const forms = {
        fontaine: () => shape.fountain(l.radiusM),
        temple: () => shape.shikhara(l.radiusM, l.heightM),
        treillis: () => shape.lattice(l.radiusM, l.heightM),
        obelisque: () => shape.obelisk(l.radiusM, l.heightM),
        minaret: () => shape.minaret(l.radiusM, l.heightM),
        clocher: () => shape.belfry(l.radiusM, l.heightM * 0.8),
        "tour-fort": () => shape.minaret(l.radiusM, l.heightM),
    };
    return moved(forms[l.kind]?.() ?? [], l.at);
}
/** Tous les repères en un maillage ; `userData` dit combien de chaque sorte sont relevés, et la part ajoutée par la règle. */
export function buildLandmarks(souq, reperes) {
    const buildings = souq.buildings.filter((b) => b.landmark !== undefined && b.footprint.length >= 4);
    const points = souq.landmarks ?? [];
    const anchor = (l) => l.at ?? l.footprint[0];
    const minarets = [...buildings, ...points].filter((l) => l.landmark === "minaret" || l.kind === "minaret").map(anchor);
    const ctx = { tones: souq.palette.buildings, route: souq.route, reperes, minarets, walls: souq.buildings.map(footprintOf) };
    const counts = {};
    const parts = closest([...buildings, ...points], souq.route, MAX_LANDMARKS, anchor).flatMap((l) => {
        const own = l.at ? standing(l, ctx) : onBuilding(l, ctx);
        const kind = l.at ? l.kind : l.landmark;
        if (own.length > 0)
            counts[kind] = (counts[kind] ?? 0) + 1;
        return own;
    });
    const mesh = new Mesh(mergeParts(parts), toonMaterial({ vertexColors: true }));
    mesh.name = "reperes";
    mesh.userData["counts"] = counts;
    return mesh;
}
/** Les noms à montrer : un repère nommé près du parcours devient une plaque au sol, comme une rue (`street-names.js`). */
export const landmarkSigns = (souq) => [
    ...souq.buildings.filter((b) => b.landmark !== undefined && b.name !== undefined).map((b) => ({ name: b.name, at: heartOf(b.footprint).at })),
    ...(souq.landmarks ?? []).filter((l) => l.name !== undefined).map((l) => ({ name: l.name, at: l.at })),
];
