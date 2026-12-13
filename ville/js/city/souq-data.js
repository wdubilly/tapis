// La ville d'un itinéraire (le souk de Doha, la Vieille ville de Pune…) telle que le casque le lit : l'extrait OpenStreetMap figé dans le dépôt (app/data/), converti
// en mètres locaux. Aucun appel réseau (le script app/scripts/extract-souq.ts produit le fichier, hors casque).
import { toLocalMetres } from "../route/geo.js";
import { materialTone, parseHex } from "./tint.js";
import { createPath } from "../route/path.js";
const lonLat = (p) => [p[0], p[1]];
/** Les teintes d'un bâtiment : sa couleur, sinon la teinte de son matériau ; le toit à part s'il a sa couleur. */
function tints(p) {
    const wall = (p.colour ? parseHex(p.colour) : undefined) ?? materialTone(p.material);
    const roof = p.roofColour ? parseHex(p.roofColour) : undefined;
    return { ...(wall === undefined ? {} : { wall }), ...(roof === undefined ? {} : { roof }) };
}
/** Le départ de la boucle est l'origine du repère local. */
export function loadSouq(extract, loop, palette) {
    const origin = lonLat(loop.geometry.coordinates[0]);
    const local = (p) => toLocalMetres(origin, lonLat(p));
    const buildings = extract.features
        .filter((f) => f.properties.kind === "building")
        .map((f) => ({
        ...(f.id === undefined ? {} : { id: f.id }),
        ...(f.properties.building ? { kind: f.properties.building } : {}),
        ...(f.properties.levels ? { levels: f.properties.levels } : {}),
        ...(f.properties.usage ? { usage: f.properties.usage } : {}),
        footprint: f.geometry.coordinates[0].map(local),
        heightM: f.properties.heightM,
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
    const props = extract.features
        .filter((f) => ["tree", "lamp", "bench", "bin", "sign"].includes(f.properties.kind))
        .map((f) => ({ kind: f.properties.kind, source: "osm", at: local(f.geometry.coordinates) }));
    return { origin, route: createPath(loop.geometry.coordinates.map(local)), buildings, roads, props, areas, hedges, palette };
}
