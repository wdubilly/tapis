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

/** L'aire d'un anneau, en degrés carrés : seul le rapport de deux aires voisines sert, la projection importe peu. */
const areaOf = (ring: readonly Pt[]): number => Math.abs(ring.slice(1).reduce((s, p, i) => s + ((ring[i] as Pt)[0] as number) * (p[1] as number) - (p[0] as number) * ((ring[i] as Pt)[1] as number), 0)) / 2;
/** Au moins cette part du contour décrite par des parties : elles seules dessinent le bâtiment. En dessous (à Venise, seul
 *  le passage couvert est souvent décrit), le contour reste entier et ses parties sont écartées, comme avant. */
export const PARTS_COVER = 0.7;

/** Les entités, chaque bâtiment dessiné soit par son contour, soit par ses parties quand elles le couvrent. */
export function dropCoveredOutlines(features: readonly ExtractFeature[]): ExtractFeature[] {
  const parts = features.filter(isPart).map((f) => ({ f, at: centreOf(ringOf(f)), area: areaOf(ringOf(f)) }));
  const dropped = new Set<ExtractFeature>();
  for (const outline of features.filter((f) => f.properties.kind === "building" && !isPart(f))) {
    const inside = parts.filter((p) => inRing(p.at, ringOf(outline)));
    if (inside.length === 0) continue;
    const covered = inside.reduce((s, p) => s + p.area, 0) >= PARTS_COVER * areaOf(ringOf(outline));
    for (const f of covered ? [outline] : inside.map((p) => p.f)) dropped.add(f);
  }
  return features.filter((f) => !dropped.has(f));
}

/** La hauteur où commence une partie : `min_height`, sinon les niveaux sautés (`building:min_level`), sinon le sol. */
export function partBaseM(tags: Record<string, string>, levelM: number): number {
  const min = parseFloat(tags["min_height"] ?? "");
  if (min > 0) return min;
  const level = parseFloat(tags["building:min_level"] ?? "");
  return level > 0 ? level * levelM : 0;
}
