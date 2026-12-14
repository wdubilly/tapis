// Les parties de bâtiment (`building:part`, Simple 3D Buildings) : gradins, tours et flèches des gratte-ciel. Quand un bâtiment
// est décrit par ses parties, son contour ne sert qu'à la carte : dessiné en plus, il cacherait les gradins sous un bloc plein.
import type { ExtractFeature } from "./osm-feature.ts";
import { inRing, type Pt } from "./osm-rings.ts";

/** Le point moyen d'un anneau fermé (le dernier sommet répète le premier). */
const centreOf = (ring: readonly Pt[]): Pt => {
  const pts = ring.slice(0, -1);
  return [pts.reduce((s, p) => s + (p[0] as number), 0) / pts.length, pts.reduce((s, p) => s + (p[1] as number), 0) / pts.length];
};

const ringOf = (f: ExtractFeature): Pt[] => (f.geometry.coordinates as Pt[][])[0] as Pt[];
const isPart = (f: ExtractFeature): boolean => f.properties.kind === "building" && f.properties.minHeightM !== undefined;

/** Les entités sans les contours de bâtiment qui contiennent une partie : les parties seules dessinent le volume. */
export function dropCoveredOutlines(features: readonly ExtractFeature[]): ExtractFeature[] {
  const centres = features.filter(isPart).map((f) => centreOf(ringOf(f)));
  return features.filter((f) => f.properties.kind !== "building" || isPart(f) || !centres.some((c) => inRing(c, ringOf(f))));
}

/** La hauteur où commence une partie : `min_height`, sinon les niveaux sautés (`building:min_level`), sinon le sol. */
export function partBaseM(tags: Record<string, string>, levelM: number): number {
  const min = parseFloat(tags["min_height"] ?? "");
  if (min > 0) return min;
  const level = parseFloat(tags["building:min_level"] ?? "");
  return level > 0 ? level * levelM : 0;
}
