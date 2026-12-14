// Extraction du quartier de Souq Waqif (et, via `extract`, de tout autre quartier : voir cities.ts) depuis OpenStreetMap (Overpass) : bâtiments et voies, en GeoJSON.
// Relançable : `npm run extract` réécrit data/souq-waqif.json. Le casque, lui, ne fait aucun appel réseau :
// il ne lit que ce fichier versionné. Données © contributeurs OpenStreetMap, licence ODbL.
import { styleOf } from "../../ville/js/city/region-palette.js";
import { feature, relationBuildings, worshipSpots, type ExtractFeature, type OverpassWay } from "./osm-feature.ts";
import { placeWorship } from "./osm-landmarks.ts";
import { LAND_WAYS } from "./osm-tags.ts";
import { WATER_QUERY, waterFeatures } from "./osm-water.ts";
import { dropCoveredOutlines } from "./osm-parts.ts";

export { DEFAULT_HEIGHT_M, buildingHeightM } from "./osm-feature.ts";

export const BBOX = { south: 25.284, west: 51.529, north: 25.29, east: 51.538 };
export const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
/** Overpass refuse (406) les requêtes sans identification. */
export const USER_AGENT = "city-extract/0.1";
export interface OverpassResponse {
  osm3s?: { timestamp_osm_base?: string };
  elements: OverpassWay[];
}
/** Les nœuds ponctuels demandés avec les bâtiments et voies : arbres, lampadaires, bancs, poubelles et panneaux (dont `highway=stop|give_way`, sans `traffic_sign`). */
export const PROP_NODES = [
  'node["natural"="tree"]', 'node["highway"="street_lamp"]', 'node["amenity"="bench"]', 'node["amenity"="waste_basket"]', 'node["traffic_sign"]',
  'node["highway"="stop"]', 'node["highway"="give_way"]', 'node["highway"="traffic_signals"]',
] as const;

/** Les repères demandés (gen-09) : lieux de culte, tours, obélisques et fontaines ; et les bâtiments en relation (à cour). */
export const LANDMARK_QUERY = [
  'nwr["amenity"="place_of_worship"]', 'nwr["man_made"~"^(tower|mast|minaret|campanile|obelisk|communications_tower)$"]', 'node["amenity"="fountain"]', 'relation["building"]',
] as const;

export function buildQuery(bbox = BBOX): string {
  const area = `(${String(bbox.south)},${String(bbox.west)},${String(bbox.north)},${String(bbox.east)})`;
  return `[out:json][timeout:90];(way["building"]${area};way["building:part"]${area};way["highway"]${area};${LAND_WAYS.map((w) => `${w}${area};`).join("")}${[...PROP_NODES, ...LANDMARK_QUERY, ...WATER_QUERY].map((n) => `${n}${area};`).join("")});out geom;`;
}

/** Le fichier : une entité par ligne, pour que les diffs de Git restent lisibles. */
export function toGeoJsonText(osm: OverpassResponse, bbox = BBOX): string {
  const houseM = styleOf([bbox.west, bbox.south]).hauteur;
  const own = dropCoveredOutlines(osm.elements.flatMap((e): ExtractFeature[] => (e.type === "relation" ? relationBuildings(e, houseM) : [feature(e, houseM) ?? []].flat())));
  const features = [...own, ...placeWorship(own, worshipSpots(osm.elements)), ...waterFeatures(osm.elements, bbox)].map((f) => ({ type: "Feature", ...f }));
  const head = JSON.stringify({
    type: "FeatureCollection",
    attribution: "© contributeurs OpenStreetMap, licence ODbL",
    extractedFrom: osm.osm3s?.timestamp_osm_base ?? "",
  });
  return `${head.slice(0, -1)},"features":[\n${features.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`;
}

/** Interroge Overpass et rend le texte du fichier d'extrait. */
export async function extract(fetchFn: typeof fetch, bbox = BBOX, userAgent = USER_AGENT): Promise<string> {
  const response = await fetchFn(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: buildQuery(bbox) }),
  });
  if (!response.ok) throw new Error(`Overpass a répondu ${String(response.status)} : extraction impossible.`);
  return toGeoJsonText((await response.json()) as OverpassResponse, bbox);
}
