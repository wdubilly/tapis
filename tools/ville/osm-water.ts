// L'eau et ses bords (gen-10) lus d'OpenStreetMap : mer (trait de côte), lacs, rivières et bassins, jetées et quais.
import type { OverpassWay } from "./osm-feature.ts";
import { clipRing, isClosed, joinLines, seaPolygons, type Box, type Pt } from "./osm-rings.ts";

/** Ce que l'extraction demande à Overpass pour l'eau : voies et relations (une grande rivière est une relation). */
export const WATER_QUERY = [
  'way["natural"~"^(water|coastline)$"]', 'relation["natural"="water"]', 'way["amenity"="fountain"]',
  'way["man_made"~"^(pier|quay|breakwater)$"]', 'relation["man_made"~"^(pier|quay)$"]',
] as const;

export interface WaterFeature {
  type: "Feature";
  id: number;
  properties: { kind: "water"; water: "mer" | "bassin" } | { kind: "pier" };
  geometry: { type: "Polygon"; coordinates: Pt[][] } | { type: "LineString"; coordinates: Pt[] };
}

const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;
export const lineOf = (geometry: readonly { lat: number; lon: number }[] = []): Pt[] => geometry.map((p) => [p.lon, p.lat]);
const rounded = (line: readonly Pt[]): Pt[] => line.map((p) => p.map(round6));

/** Les contours d'une relation, morceaux mis bout à bout : dehors, et dedans (cours, îles). */
export function relationRings(relation: OverpassWay): { outer: Pt[][]; inner: Pt[][] } {
  const of = (role: string): Pt[][] => joinLines((relation.members ?? []).filter((m) => m.type === "way" && m.role === role).map((m) => lineOf(m.geometry)), true).filter(isClosed);
  return { outer: of("outer"), inner: of("inner") };
}

const PIERS = new Set(["pier", "quay", "breakwater"]);

/** L'eau et les jetées de l'emprise, découpées à celle-ci ; l'eau couverte ou à sec une partie de l'année n'est pas posée. */
export function waterFeatures(elements: readonly OverpassWay[], box: Box): WaterFeature[] {
  const polygon = (id: number, properties: WaterFeature["properties"], rings: readonly Pt[][]): WaterFeature[] => {
    const [outer, ...holes] = rings.map((r) => rounded(clipRing(r, box)));
    return outer === undefined || outer.length === 0 ? [] : [{ type: "Feature", id, properties, geometry: { type: "Polygon", coordinates: [outer, ...holes.filter((h) => h.length > 0)] } }];
  };
  const coast = elements.filter((e) => e.tags?.["natural"] === "coastline").map((e) => lineOf(e.geometry));
  const sea = seaPolygons(coast, box).flatMap((rings, i) => polygon(i + 1, { kind: "water", water: "mer" }, rings));
  const inland = elements.flatMap((e): WaterFeature[] => {
    const tags = e.tags ?? {};
    const pier = PIERS.has(tags["man_made"] ?? "");
    const basin = tags["natural"] === "water" || tags["amenity"] === "fountain";
    if ((!pier && !basin) || tags["intermittent"] === "yes" || tags["tunnel"] !== undefined || tags["covered"] === "yes") return [];
    const properties: WaterFeature["properties"] = pier ? { kind: "pier" } : { kind: "water", water: "bassin" };
    if (e.type === "relation") {
      const { outer, inner } = relationRings(e);
      return outer.flatMap((ring, i) => polygon(e.id * 1000 + i, properties, i === 0 ? [ring, ...inner] : [ring]));
    }
    const line = lineOf(e.geometry);
    if (isClosed(line)) return polygon(e.id, properties, [line]);
    return pier && line.length >= 2 ? [{ type: "Feature", id: e.id, properties, geometry: { type: "LineString", coordinates: rounded(line) } }] : [];
  });
  return [...sea, ...inland];
}
