// Les photos de rue qui montrent des façades (gen-15) : sur une randonnée, la plupart sont prises en forêt ou dans les
// champs, et leurs couleurs (feuillage, terre, ombre) teintaient les façades. Seules restent les photos prises près d'un
// bâtiment de l'extrait ; sans aucune, la palette de la région prend le relais, comme faute de photo.
import { distanceM, type LonLat } from "../../ville/js/route/geo.js";
import type { PhotoSearch } from "./photo-search.ts";

/** Au-delà de cette distance au plus proche sommet d'un bâtiment, la photo ne montre pas de façade. */
export const NEAR_BUILDING_M = 40;
interface Extract { features: { properties: { kind: string }; geometry: { type: string; coordinates: unknown } }[] }

/** Les sommets des contours extérieurs des bâtiments de l'extrait (polygones et multipolygones). */
export function buildingCorners(extract: Extract): LonLat[] {
  const rings = extract.features.filter((f) => f.properties.kind === "building").flatMap((f) =>
    f.geometry.type === "Polygon" ? [(f.geometry.coordinates as number[][][])[0]] : f.geometry.type === "MultiPolygon" ? (f.geometry.coordinates as number[][][][]).map((p) => p[0]) : []);
  return rings.flatMap((r) => r as unknown as LonLat[]);
}

/** La recherche réduite aux photos prises près d'un bâtiment, avec une note sur celles écartées. */
export function nearBuildings(search: PhotoSearch, extract: Extract): PhotoSearch {
  const corners = buildingCorners(extract);
  const photos = search.photos.filter((p) => corners.some((c) => distanceM([p.lon, p.lat], c) <= NEAR_BUILDING_M));
  const away = search.photos.length - photos.length;
  return away === 0 ? search : { ...search, photos, notes: [...search.notes, `${String(away)} photo(s) écartée(s) : à plus de ${String(NEAR_BUILDING_M)} m de tout bâtiment (sentier, campagne)`] };
}
