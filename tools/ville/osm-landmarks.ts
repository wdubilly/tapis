// Les repères (gen-09) lus des balises OpenStreetMap : lieux de culte, tours, forts, fontaines. Une règle sur les balises, sans
// identifiant ni nom de ville ; ce qui n'est pas reconnu garde le rendu ordinaire (extrusion et façade de la région).
import { inRing, type Pt } from "./osm-rings.ts";

export type Landmark = "mosquee" | "eglise" | "temple" | "minaret" | "clocher" | "tour-fort" | "treillis" | "fort" | "fontaine" | "obelisque";
type Tags = Record<string, string>;

/** Hauteur d'un repère sans `height` ni niveaux : une tour sans hauteur n'est pas une maison de deux étages. */
const DEFAULT_HEIGHTS: Partial<Record<Landmark, number>> = { minaret: 25, clocher: 25, "tour-fort": 10, treillis: 40, obelisque: 15, fontaine: 1, temple: 4 };
export const landmarkHeightM = (kind: Landmark): number | undefined => DEFAULT_HEIGHTS[kind];

const BUILDINGS: Record<string, Landmark> = {
  mosque: "mosquee", church: "eglise", cathedral: "eglise", basilica: "eglise", chapel: "eglise", temple: "temple", shrine: "temple",
  bell_tower: "clocher", campanile: "clocher", minaret: "minaret", fort: "fort",
};
const RELIGIONS: Record<string, Landmark> = { muslim: "mosquee", christian: "eglise", hindu: "temple", jain: "temple", buddhist: "temple", sikh: "temple" };
const TOWERS: Record<string, Landmark> = { minaret: "minaret", bell_tower: "clocher", defensive: "tour-fort", watchtower: "tour-fort", communication: "treillis", radio: "treillis" };

/** Un château qui n'est pas une forteresse (palais, manoir) n'a pas de créneaux. */
const PALACES = new Set(["palace", "stately", "manor", "palace;fortress", "residenz", "shiro"]);
const isFort = (tags: Tags): boolean => tags["building"] !== undefined && (tags["historic"] === "fort" || ((tags["historic"] === "castle" || tags["building"] === "castle") && !PALACES.has(tags["castle_type"] ?? "") && tags["building"] !== "palace" && tags["tourism"] !== "museum"));

/** Le lieu de culte d'un objet `amenity=place_of_worship`, par sa religion ; rien si elle est absente ou sans forme prévue. */
export const worshipOf = (tags: Tags): Landmark | undefined => (tags["amenity"] === "place_of_worship" ? RELIGIONS[tags["religion"] ?? ""] : undefined);

/** Le repère que disent les balises d'un objet, ou rien. Une tour précise (minaret) l'emporte sur le lieu de culte. */
export function landmarkOf(tags: Tags): Landmark | undefined {
  const made = tags["man_made"];
  if (made === "minaret") return "minaret";
  if (made === "campanile") return "clocher";
  if (made === "obelisk" || tags["memorial"] === "obelisk") return "obelisque";
  if (made === "tower" || made === "mast" || made === "communications_tower") {
    const tower = tags["tower:construction"] === "lattice" || made === "communications_tower" ? "treillis" : TOWERS[tags["tower:type"] ?? ""];
    if (tower) return tower;
  }
  if (tags["amenity"] === "fountain") return "fontaine";
  if (isFort(tags)) return "fort";
  return worshipOf(tags) ?? BUILDINGS[(tags["building"] ?? "").trim().toLowerCase()];
}

/** Le nom d'un repère, en français, sinon en anglais, sinon tel quel : seuls les repères gardent leur nom dans l'extrait. */
export const landmarkName = (tags: Tags): string | undefined => tags["name:fr"] || tags["name:en"] || tags["name"] || undefined;

interface Feat { id: number; properties: object; geometry: { type: string; coordinates: unknown } }
export interface WorshipSpot { id: number; at: Pt; kind: Landmark; name?: string }

/**
 * Un lieu de culte noté comme un point (ou une parcelle, par son centre) marque le bâtiment qui le contient. Seul un petit temple
 * sans bâtiment autour reste un repère à part : les oratoires de rue ; une mosquée ou une église sans bâtiment n'est pas inventée.
 */
export function placeWorship(features: readonly Feat[], spots: readonly WorshipSpot[]): Feat[] {
  const buildings = features.filter((f) => (f.properties as { kind: string }).kind === "building");
  const alone: Feat[] = [];
  for (const spot of spots) {
    const host = buildings.find((b) => inRing(spot.at, (b.geometry.coordinates as Pt[][])[0] as Pt[]));
    const named = spot.name ? { name: spot.name } : {};
    if (host) host.properties = { landmark: spot.kind, ...named, ...host.properties };
    else if (spot.kind === "temple") alone.push({ id: spot.id, properties: { kind: "landmark", landmark: spot.kind, heightM: landmarkHeightM(spot.kind), radiusM: 1.2, ...named }, geometry: { type: "Point", coordinates: spot.at } });
  }
  return alone;
}
