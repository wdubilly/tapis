// La ville d'un itinéraire (le souk de Doha, la Vieille ville de Pune…) telle que le casque le lit : l'extrait OpenStreetMap figé dans le dépôt (app/data/), converti
// en mètres locaux. Aucun appel réseau (le script app/scripts/extract-souq.ts produit le fichier, hors casque).
import { toLocalMetres } from "../route/geo.js";
import { materialTone, parseHex } from "./tint.js";
import { createPath } from "../route/path.js";
import { BESIDE_M, roadUnder, sidewalkRoute } from "./sidewalk-route.js";
import { roadSeed } from "./lamp-rule.js";
import { clearOfRoute } from "./near-route.js";
import { toKerb } from "./kerb-props.js";
import { figurantsKeyOf } from "./region-palette.js";
import { bundledCatalogue } from "./traffic-assets.js";
import { regionSetting } from "./traffic-catalog.js";
const lonLat = (p) => [p[0], p[1]];
/** Les teintes d'un bâtiment : sa couleur, sinon la teinte de son matériau ; le toit à part s'il a sa couleur. */
function tints(p) {
    const wall = (p.colour ? parseHex(p.colour) : undefined) ?? materialTone(p.material);
    const roof = p.roofColour ? parseHex(p.roofColour) : undefined;
    return { ...(wall === undefined ? {} : { wall }), ...(roof === undefined ? {} : { roof }) };
}
/** Le côté de conduite de la région et les voies à voitures : le parcours prend le trottoir où les voitures vont dans son sens. */
const driveOf = (origin) => ({ conduite: regionSetting(bundledCatalogue, figurantsKeyOf(origin)).conduite, chaussee: bundledCatalogue.lieux.chaussee });
/** Le bras d'un lampadaire du relevé se tend vers la chaussée la plus proche (sa lumière tombe sur la rue, pas sur le mur). */
export function lampYaw(at, roads, cars) {
    const road = roadUnder(at, roads, cars, BESIDE_M);
    return road === undefined ? {} : { yaw: Math.atan2(road.at.x - at.x, road.at.z - at.z) };
}
/** Un arbre du relevé prend l'essence de la rue qu'il borde (graine de la voie) : une rue d'une seule essence, comme en vrai. */
export function treeGroup(at, roads, streets) {
    const road = roadUnder(at, roads, streets, BESIDE_M);
    return road === undefined ? {} : { group: roadSeed(road.road) >>> 0 };
}
/** Le modèle d'un panneau selon son genre relevé : stop, danger, ou la plaque de rue par défaut. */
const SIGN_MODELS = { stop: "sign-stop", danger: "sign-warning" };
export const signModel = (sign) => (SIGN_MODELS[sign] === undefined ? {} : { model: SIGN_MODELS[sign] });
/** Le départ de la boucle est l'origine du repère local. */
export function loadSouq(extract, loop, palette) {
    const origin = lonLat(loop.geometry.coordinates[0]);
    const drive = driveOf(origin);
    const local = (p) => toLocalMetres(origin, lonLat(p));
    const buildings = extract.features
        .filter((f) => f.properties.kind === "building")
        .map((f) => ({
        ...(f.id === undefined ? {} : { id: f.id }),
        ...(f.properties.building ? { kind: f.properties.building } : {}),
        ...(f.properties.levels ? { levels: f.properties.levels } : {}),
        ...(f.properties.usage ? { usage: f.properties.usage } : {}),
        ...(f.properties.landmark ? { landmark: f.properties.landmark } : {}),
        ...(f.properties.name ? { name: f.properties.name } : {}),
        footprint: f.geometry.coordinates[0].map(local),
        ...(f.geometry.coordinates.length > 1 ? { holes: f.geometry.coordinates.slice(1).map((r) => r.map(local)) } : {}),
        heightM: f.properties.heightM,
        ...(f.properties.minHeightM ? { baseM: f.properties.minHeightM } : {}),
        ...tints(f.properties),
        ...(f.properties.roofShape === "gabled" ? { roofShape: "gabled" } : {}),
    }));
    const roads = extract.features
        .filter((f) => f.properties.kind === "highway")
        .map((f) => ({
        ...(f.id === undefined ? {} : { id: f.id }),
        highway: f.properties.highway,
        points: f.geometry.coordinates.map(local),
        ...(f.properties.name ? { name: f.properties.name } : {}),
        ...(f.properties.sidewalk ? { sidewalk: f.properties.sidewalk } : {}),
        ...(f.properties.footway ? { footway: f.properties.footway } : {}),
        ...(f.properties.oneway ? { oneway: f.properties.oneway } : {}),
        ...(f.properties.lanes ? { lanes: f.properties.lanes } : {}),
        ...(f.properties.surface ? { surface: f.properties.surface } : {}),
    }));
    const areas = extract.features
        .filter((f) => f.properties.kind === "area")
        .map((f) => ({ kind: f.properties.area, ring: f.geometry.coordinates[0].map(local) }));
    const hedges = extract.features
        .filter((f) => f.properties.kind === "hedge")
        .map((f) => ({ points: f.geometry.coordinates.map(local) }));
    const fences = extract.features
        .filter((f) => f.properties.kind === "fence")
        .map((f) => ({ points: f.geometry.coordinates.map(local) }));
    const props = extract.features
        .filter((f) => ["tree", "lamp", "bench", "bin", "sign", "signal"].includes(f.properties.kind))
        .map((f) => ({ kind: f.properties.kind, source: "osm", at: local(f.geometry.coordinates), ...signModel(f.properties.sign) }))
        .map((p) => toKerb(p, roads, drive))
        .map((p) => (p.kind === "lamp" ? { ...p, ...lampYaw(p.at, roads, drive.chaussee) } : p))
        .map((p) => (p.kind === "tree" ? { ...p, ...treeGroup(p.at, roads, [...drive.chaussee, "pedestrian"]) } : p));
    const landmarks = extract.features
        .filter((f) => f.properties.kind === "landmark")
        .map(({ properties: p, geometry }) => ({ kind: p.landmark, heightM: p.heightM, radiusM: p.radiusM, at: local(geometry.coordinates), ...(p.name ? { name: p.name } : {}) }));
    const water = extract.features
        .filter((f) => f.properties.kind === "water")
        .map((f) => ({ kind: f.properties.water, rings: f.geometry.coordinates.map((r) => r.map(local)) }));
    const piers = extract.features
        .filter((f) => f.properties.kind === "pier")
        .map(({ geometry: g }) => ({ closed: g.type === "Polygon", points: (g.type === "Polygon" ? g.coordinates[0] : g.coordinates).map(local) }));
    const route = sidewalkRoute(createPath(loop.geometry.coordinates.map(local)), roads, buildings, drive);
    // Rien du relevé ne reste sur le chemin suivi : un objet qui le gêne est écarté en travers, jamais retiré.
    // La pente du parcours, tous les `stepM` mètres de la boucle (tools/ville/relief.ts) : le tapis la suit pendant la marche.
    const profile = loop.properties?.profile, terrain = loop.properties?.terrain;
    return { origin, route, buildings, roads, props: props.map((p) => clearOfRoute(p, route)), areas, hedges, fences, landmarks, water, piers, palette, ...(profile ? { profile } : {}), ...(terrain ? { terrain } : {}) };
}
