// Un objet OpenStreetMap (point, voie ou relation) devient une entité de l'extrait : bâtiment, voie, surface, mobilier ou repère.
import { distanceM, toLocalMetres, type LonLat } from "../../ville/js/route/geo.js";
import { areaKind, buildingKind, buildingLevels, buildingLook, footwayKind, lanesOf, onewayOf, propKind, roofShape, signType, sidewalkSides, surfaceOf, usageOf, type AreaKind, type Sidewalk, type Surface, type Usage } from "./osm-tags.ts";
import { landmarkHeightM, landmarkName, landmarkOf, worshipOf, type Landmark, type WorshipSpot } from "./osm-landmarks.ts";
import type { Pt } from "./osm-rings.ts";
import { lineOf, relationRings } from "./osm-water.ts";
import { partBaseM } from "./osm-parts.ts";

/** Hauteur d'un bâtiment sans `height` ni `building:levels` : une maison de souk de deux niveaux. */
export const DEFAULT_HEIGHT_M = 7;
export const LEVEL_HEIGHT_M = 3;

export interface OverpassWay {
  type: string;
  id: number;
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  /** Position d'un nœud (arbre, lampadaire, banc, poubelle, panneau). */
  lat?: number;
  lon?: number;
  /** Les morceaux d'une relation (bâtiment à cour, rivière). */
  members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[];
}
export interface ExtractFeature {
  type: "Feature";
  id: number;
  properties:
    | { kind: "building"; heightM: number; building?: string; levels?: number; usage?: Usage; colour?: string; roofColour?: string; material?: string; roofShape?: "gabled"; landmark?: Landmark; name?: string; minHeightM?: number }
    | { kind: "landmark"; landmark: Landmark; heightM: number; radiusM: number; name?: string }
    | { kind: "highway"; highway: string; name?: string; sidewalk?: Sidewalk; footway?: "sidewalk" | "crossing"; oneway?: "forward" | "backward"; lanes?: number; surface?: Surface }
    | { kind: "area"; area: AreaKind }
    | { kind: "hedge" | "fence" }
    | { kind: "tree" | "lamp" | "bench" | "bin" | "signal" }
    | { kind: "sign"; sign: "stop" | "danger" | "autre" };
  geometry: { type: "Polygon"; coordinates: Pt[][] } | { type: "LineString"; coordinates: number[][] } | { type: "Point"; coordinates: number[] };
}

/** Hauteur en mètres : `height` si lisible, sinon les niveaux, sinon la valeur par défaut (ou celle du repère). */
export function buildingHeightM(tags: Record<string, string>, fallback = DEFAULT_HEIGHT_M): number {
  const height = parseFloat(tags["height"] ?? "");
  if (height > 0) return height;
  const levels = parseFloat(tags["building:levels"] ?? "");
  if (levels > 0) return levels * LEVEL_HEIGHT_M;
  return fallback;
}

const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;

/** La balise `building`, les étages et l'usage (`shop`, `amenity`), gardés pour les façades ; sans balise lisible, rien (repli côté rendu). */
const kindOf = (tags: Record<string, string>): { building?: string; levels?: number; usage?: Usage } => {
  const building = buildingKind(tags);
  const levels = buildingLevels(tags);
  const usage = usageOf(tags);
  return { ...(building ? { building } : {}), ...(levels ? { levels } : {}), ...(usage ? { usage } : {}) };
};

/** Le repère que disent les balises d'un bâtiment, avec son nom : seuls les repères gardent le leur. */
const landmarkTags = (tags: Record<string, string>): { landmark?: Landmark; name?: string } => {
  const landmark = landmarkOf(tags);
  const name = landmarkName(tags);
  return landmark ? { landmark, ...(name ? { name } : {}) } : {};
};

/** Un temple garde la hauteur d'une maison s'il n'en dit rien : sa flèche est posée sur le toit par le rendu. */
const buildingProperties = (tags: Record<string, string>, houseM: number): ExtractFeature["properties"] => {
  const landmark = landmarkTags(tags);
  const tower = landmark.landmark !== undefined && landmark.landmark !== "temple" ? landmarkHeightM(landmark.landmark) : houseM;
  return { kind: "building", heightM: buildingHeightM(tags, tower), ...kindOf(tags), ...buildingLook(tags), ...roofOf(tags), ...landmark };
};

/** Le rayon d'un repère noté comme un simple point. */
const NODE_RADIUS_M = 1.5;

/** Un repère sans emprise de bâtiment : une fontaine, un mât ; posé en un point, large de `radiusM`. */
function standing(id: number, tags: Record<string, string>, at: Pt, radiusM: number): ExtractFeature | undefined {
  const { landmark, name } = landmarkTags(tags);
  if (landmark === undefined || worshipOf(tags) !== undefined) return undefined;
  const heightM = buildingHeightM(tags, landmarkHeightM(landmark));
  return { type: "Feature", id, properties: { kind: "landmark", landmark, heightM, radiusM, ...(name ? { name } : {}) }, geometry: { type: "Point", coordinates: at.map(round6) } };
}

/** Le centre d'un contour et son rayon moyen, en mètres (au plus 8 : une fontaine, pas un lac). */
function centreOf(line: readonly Pt[]): { at: Pt; radiusM: number } {
  const points = line.slice(0, -1) as [number, number][];
  const [lon, lat] = [0, 1].map((k) => points.reduce((sum, p) => sum + (p[k] as number), 0) / points.length) as [number, number];
  const mean = points.reduce((sum, p) => sum + distanceM([lon, lat], p), 0) / points.length;
  return { at: [lon, lat], radiusM: Math.round(Math.min(8, mean) * 10) / 10 };
}

/** Les bâtiments d'une relation : un par contour extérieur, le premier avec ses cours. */
export function relationBuildings(relation: OverpassWay, houseM = DEFAULT_HEIGHT_M): ExtractFeature[] {
  if (relation.tags?.["building"] === undefined) return [];
  const { outer, inner } = relationRings(relation);
  const properties = buildingProperties(relation.tags, houseM);
  return outer.map((ring, i) => ({
    type: "Feature", id: relation.id * 1000 + i, properties: { ...properties },
    geometry: { type: "Polygon", coordinates: [ring, ...(i === 0 ? inner : [])].map((r) => r.map((p) => p.map(round6))) },
  }));
}

/** Les lieux de culte notés sans bâtiment : un point, ou une parcelle par son centre. */
export function worshipSpots(elements: readonly OverpassWay[]): WorshipSpot[] {
  return elements.flatMap((e) => {
    const tags = e.tags ?? {};
    const kind = worshipOf(tags);
    if (kind === undefined || (tags["building"] !== undefined && e.type !== "node")) return [];
    const at = e.lat !== undefined && e.lon !== undefined ? [e.lon, e.lat] : lineOf(e.geometry).length >= 4 ? centreOf(lineOf(e.geometry)).at : undefined;
    const name = landmarkName(tags);
    return at === undefined ? [] : [{ id: e.id, at: at.map(round6), kind, ...(name ? { name } : {}) }];
  });
}

const roofOf = (tags: Record<string, string>): { roofShape?: "gabled" } => {
  const shape = roofShape(tags);
  return shape ? { roofShape: shape } : {};
};

/** Un abri, un garage, une remise (moins de 30 m² au sol) : 3 m de haut s'il n'en dit rien, pas une maison. */
export const SHED_AREA_M2 = 30;
export const SHED_M = 3;
const areaM2 = (line: readonly number[][]): number => {
  const pts = line.map((p) => toLocalMetres(line[0] as LonLat, p as LonLat));
  return Math.abs(pts.slice(1).reduce((sum, b, i) => sum + (pts[i] as { x: number }).x * b.z - b.x * (pts[i] as { z: number }).z, 0)) / 2;
};

/** L'entité d'un objet ; `houseM` : la hauteur d'une maison de la région, quand rien ne la dit. */
export function feature(way: OverpassWay, houseM = DEFAULT_HEIGHT_M): ExtractFeature | undefined {
  const tags = way.tags ?? {};
  const prop = way.type === "node" ? propKind(tags) : undefined;
  if (way.type === "node") {
    if (way.lat === undefined || way.lon === undefined) return undefined;
    if (!prop) return standing(way.id, tags, [way.lon, way.lat], NODE_RADIUS_M);
    const properties = prop === "sign" ? { kind: prop, sign: signType(tags) } : { kind: prop };
    return { type: "Feature", id: way.id, properties, geometry: { type: "Point", coordinates: [round6(way.lon), round6(way.lat)] } };
  }
  const line = (way.geometry ?? []).map((p) => [round6(p.lon), round6(p.lat)]);
  const part = tags["building:part"];
  if (part !== undefined && part !== "no" && tags["building"] === undefined) {
    // Une partie (gradin, tour, flèche) : posée à sa hauteur de départ ; sans volume, rien.
    const properties = { ...buildingProperties({ ...tags, building: part }, houseM), minHeightM: partBaseM(tags, LEVEL_HEIGHT_M) } as ExtractFeature["properties"] & { heightM: number; minHeightM: number };
    if (line.length < 4 || properties.heightM <= properties.minHeightM) return undefined;
    return { type: "Feature", id: way.id, properties, geometry: { type: "Polygon", coordinates: [line] } };
  }
  if (tags["building"] !== undefined) {
    // Un bâtiment est un anneau fermé d'au moins trois sommets.
    if (line.length < 4) return undefined;
    return {
      type: "Feature",
      id: way.id,
      properties: buildingProperties(tags, areaM2(line) < SHED_AREA_M2 ? Math.min(houseM, SHED_M) : houseM),
      geometry: { type: "Polygon", coordinates: [line] },
    };
  }
  if (tags["highway"] === undefined && landmarkOf(tags) !== undefined) {
    if (line.length < 4) return undefined;
    const { at, radiusM } = centreOf(line);
    return standing(way.id, tags, at, radiusM);
  }
  const area = areaKind(tags);
  if (tags["highway"] === undefined && area !== undefined) {
    return line.length < 4 ? undefined : { type: "Feature", id: way.id, properties: { kind: "area", area }, geometry: { type: "Polygon", coordinates: [line] } };
  }
  if (tags["highway"] === undefined) {
    // Haies et clôtures : des lignes, dessinées section après section (ville/js/city/along-lines.js).
    const barrier = tags["barrier"] === "hedge" ? "hedge" : tags["barrier"] === "fence" ? "fence" : undefined;
    return line.length < 2 || barrier === undefined ? undefined : { type: "Feature", id: way.id, properties: { kind: barrier }, geometry: { type: "LineString", coordinates: line } };
  }
  if (line.length < 2) return undefined;
  const sidewalk = sidewalkSides(tags);
  const footway = footwayKind(tags);
  const oneway = onewayOf(tags);
  const lanes = lanesOf(tags);
  const surface = surfaceOf(tags);
  return {
    type: "Feature",
    id: way.id,
    properties: {
      kind: "highway",
      highway: tags["highway"],
      ...(tags["name"] ? { name: tags["name"] } : {}),
      ...(sidewalk ? { sidewalk } : {}),
      ...(footway ? { footway } : {}),
      ...(oneway ? { oneway } : {}),
      ...(lanes ? { lanes } : {}),
      ...(surface ? { surface } : {}),
    },
    geometry: { type: "LineString", coordinates: line },
  };
}

