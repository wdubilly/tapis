// L'eau de la ville (gen-10, APP-003) : mer, rivières et bassins de l'extrait OpenStreetMap, posés à plat à la teinte de la région,
// avec un clapot dessiné par le shader ; jetées, quais et margelles rendent le bord lisible. Sans donnée d'eau : aucun maillage.
// Au loin, l'eau se fond dans le brouillard de la scène comme la ville : pas d'horizon ni de ciel ajoutés.
import { Color, DoubleSide, Group, Mesh, ShapeUtils, Vector2 } from "three";
import { closest } from "./near-route.js";
import { addQuad, addTriangle, newSoup, soupGeometry } from "./soup.js";
import { NIGHT, toonMaterial } from "./toon.js";
import { distanceToLine } from "./tree-instances.js";
import { addShallows } from "./water-shallows.js";
export const MAX_BASINS = 60;
export const MAX_PIERS = 80;
/** Au-dessus des pelouses (0,03), sous les voies (0,05) : un pont reste au-dessus de l'eau. */
const WATER_LIFT_M = 0.035;
/** Un bassin (fontaine, pièce d'eau) est surélevé dans sa margelle, donc au-dessus du pavage de sa place ; une rivière non. */
const BASIN_LIFT_M = 0.35;
export const MAX_BASIN_AREA_M2 = 1500;
const PIER_LIFT_M = 0.045;
const PIER_HALF_WIDTH_M = 1.5;
/** La margelle : un muret bas au bord de l'eau, près du parcours seulement ; jamais sur une plage ni en travers du parcours. */
export const KERB_DISTANCE_M = 150;
const KERB_HEIGHT_M = 0.45;
const KERB_HALF_WIDTH_M = 0.2;
const BEACH_GAP_M = 8;
const ROUTE_CLEAR_M = 2;
const STONE = new Color(0xbcb4a2);
const STONE_TOP = new Color(0xd2cab8);
const UP = [0, 1, 0];
/** La hauteur d'une nappe : celle d'un bassin, si elle est petite et à l'écart du parcours, sinon celle du sol. */
export function levelOf(water, route) {
    const ring = water.rings[0];
    const area = Math.abs(ring.slice(1).reduce((sum, b, i) => sum + ring[i].x * b.z - b.x * ring[i].z, 0) / 2);
    return area <= MAX_BASIN_AREA_M2 && ring.every((p) => distanceToLine(p, route.points) > ROUTE_CLEAR_M) ? BASIN_LIFT_M : WATER_LIFT_M;
}
function addSurface(soup, rings, y, color) {
    const [outer, ...holes] = rings.map((r) => r.slice(0, -1).map((p) => new Vector2(p.x, p.z)));
    const points = [outer, ...holes].flat();
    for (const t of ShapeUtils.triangulateShape(outer, holes)) {
        const [a, b, c] = t.map((i) => [points[i].x, y, points[i].y]);
        addTriangle(soup, a, b, c, color, UP);
    }
}
/** Une bande de part et d'autre d'un segment, à plat à la hauteur `y` ; avec des flancs si `walls`. */
function addStrip(soup, a, b, half, y, walls) {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length === 0)
        return;
    const [nx, nz] = [(-(b.z - a.z) / length) * half, ((b.x - a.x) / length) * half];
    const corner = (p, side, h) => [p.x + nx * side, h, p.z + nz * side];
    addQuad(soup, corner(a, 1, y), corner(b, 1, y), corner(b, -1, y), corner(a, -1, y), STONE_TOP, UP);
    for (const side of walls ? [1, -1] : [])
        addQuad(soup, corner(a, side, 0), corner(b, side, 0), corner(b, side, y), corner(a, side, y), STONE, [nx * side, 0, nz * side]);
}
/** Un côté de l'emprise de l'extrait n'est pas un rivage : le contour y a été coupé tout droit. */
export function isCut(a, b, box) {
    const on = (k, v) => Math.abs(a[k] - v) < 0.5 && Math.abs(b[k] - v) < 0.5;
    return box.some((v, i) => on(i % 2 === 0 ? "x" : "z", v));
}
/** Les segments de rivage qui reçoivent une margelle. */
/** L'emprise des contours de la mer (x0, z0, x1, z1) : ses côtés sont les coupes de l'extrait (isCut). */
export function seaBox(water) {
    const sides = water.filter((w) => w.kind === "mer").flatMap((w) => w.rings.flat());
    const span = (values) => values.reduce(([low, high], v) => [Math.min(low, v), Math.max(high, v)], [Infinity, -Infinity]);
    const [[x0, x1], [z0, z1]] = [span(sides.map((p) => p.x)), span(sides.map((p) => p.z))];
    return [x0, z0, x1, z1];
}
export function shoreline(water, areas, route) {
    const beaches = areas.filter((a) => a.kind === "beach");
    const box = seaBox(water);
    return water.flatMap((w) => w.rings).flatMap((ring) => ring.slice(1).flatMap((b, i) => {
        const a = ring[i];
        const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
        const far = distanceToLine(mid, route.points);
        if (far > KERB_DISTANCE_M || far < ROUTE_CLEAR_M || isCut(a, b, box))
            return [];
        return beaches.some((beach) => distanceToLine(mid, beach.ring) < BEACH_GAP_M) ? [] : [[a, b]];
    }));
}
// vGlance : 1 quand l'eau est vue de biais (le ciel s'y reflète), 0 vue d'en haut
const VERTEX_DECL = "varying vec2 vWater;\nvarying float vGlance;\n#include <common>";
const VERTEX_SET = "#include <begin_vertex>\nvWater = transformed.xz;\nvec4 waterWorld = modelMatrix * vec4(transformed, 1.0);\nvGlance = 1.0 - abs(normalize(cameraPosition - waterWorld.xyz).y);";
const FRAGMENT_DECL = "uniform float waterTime;\nuniform float waterNight;\nvarying vec2 vWater;\nvarying float vGlance;\n#include <common>";
/** Part du reflet du ciel au plus rasant, et ses teintes de jour et de nuit. */
export const SHEEN = 0.5;
/** Deux houles croisées : une crête claire, un creux sombre ; l'effet s'éteint au loin (pas de scintillement). */
const FRAGMENT_SET = `#include <color_fragment>
float waterNear = 1.0 - smoothstep(0.4, 2.0, fwidth(vWater.x) + fwidth(vWater.y));
float swell = sin(vWater.x * 1.3 + vWater.y * 0.5 + waterTime) + sin(vWater.y * 1.7 - vWater.x * 0.4 - waterTime * 0.8);
diffuseColor.rgb *= 1.0 + waterNear * (0.22 * smoothstep(1.2, 1.7, swell) - 0.1 * smoothstep(0.9, 1.6, -swell));
vec3 skyTone = mix(vec3(0.78, 0.86, 0.95), vec3(0.10, 0.12, 0.22), waterNight);
diffuseColor.rgb = mix(diffuseColor.rgb, skyTone, ${SHEEN.toFixed(2)} * pow(vGlance, 5.0));`;
/** Le matériau de l'eau ; `time` est l'uniforme partagé, avancé à chaque image. */
export function waterMaterial(time) {
    const material = toonMaterial({ vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.4, polygonOffsetUnits: -1.4 });
    material.onBeforeCompile = (shader) => {
        shader.uniforms.waterTime = time;
        shader.uniforms.waterNight = NIGHT;   // le ciel reflété suit le jour et la nuit (xr/ambience.js)
        shader.vertexShader = shader.vertexShader.replace("#include <common>", VERTEX_DECL).replace("#include <begin_vertex>", VERTEX_SET);
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", FRAGMENT_DECL).replace("#include <color_fragment>", FRAGMENT_SET);
    };
    return material;
}
/** Le groupe « eau » : la nappe et ses bords, et, si la région donne la teinte `shallow` (recette `rivage`), les hauts-fonds le long de la mer ; vide si l'extrait n'a pas d'eau. */
export function buildWater(souq, colour, now = () => performance.now() / 1000, shallow = null) {
    const group = new Group();
    group.name = "eau";
    const all = souq.water ?? [];
    const water = [...all.filter((w) => w.kind === "mer"), ...closest(all.filter((w) => w.kind !== "mer"), souq.route, MAX_BASINS, (w) => w.rings[0][0])];
    const piers = closest(souq.piers ?? [], souq.route, MAX_PIERS, (p) => p.points[0]);
    if (water.length === 0 && piers.length === 0)
        return group;
    const [sheet, stone, tint] = [newSoup(), newSoup(), new Color(colour)];
    for (const w of water)
        addSurface(sheet, w.rings, levelOf(w, souq.route), tint);
    const seas = water.filter((w) => w.kind === "mer");
    if (shallow !== null && seas.length > 0) {
        const box = seaBox(water);
        addShallows(sheet, seas, souq.route, WATER_LIFT_M, tint, shallow, (a, b) => !isCut(a, b, box));
    }
    for (const pier of piers) {
        if (pier.closed)
            addSurface(stone, [pier.points], PIER_LIFT_M, STONE_TOP);
        else
            pier.points.slice(1).forEach((b, i) => { addStrip(stone, pier.points[i], b, PIER_HALF_WIDTH_M, PIER_LIFT_M, false); });
    }
    for (const [a, b] of shoreline(water, souq.areas, souq.route))
        addStrip(stone, a, b, KERB_HALF_WIDTH_M, KERB_HEIGHT_M, true);
    const time = { value: 0 };
    const surface = new Mesh(soupGeometry(sheet), waterMaterial(time));
    surface.name = "nappe";
    surface.onBeforeRender = () => { time.value = now() % 1000; };
    const edge = new Mesh(soupGeometry(stone), toonMaterial({ vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.7, polygonOffsetUnits: -1.7 }));
    edge.name = "rivage";
    group.add(surface, edge);
    return group;
}
