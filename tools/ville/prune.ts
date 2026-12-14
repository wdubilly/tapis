// Allège l'extrait d'une ville (gen-12) : seul ce qui peut se voir du parcours est gardé. Un banc ne se voit pas à 200 m, une tour si ;
// la mer, les rivières et les jetées restent entières. Les voies du parcours sont à distance nulle : elles restent toujours (APP-002).
import { toLocalMetres, type LonLat } from "../../ville/js/route/geo.js";
import { inRing, type Pt } from "./osm-rings.ts";

interface Feature { properties: { kind: string; heightM?: number }; geometry: { type: string; coordinates: unknown } }
type Local = { x: number; z: number };

/** Distance de vue par sorte (m) ; absente : toujours gardé. */
export const KEEP_M: Readonly<Record<string, number>> = { building: 350, highway: 250, area: 350, landmark: 400, tree: 180, hedge: 180, fence: 180, lamp: 150, bench: 150, bin: 150, sign: 150, signal: 150 };
/** Un bâtiment haut se voit de plus loin : sa distance grandit de ce facteur par mètre de hauteur. */
const PER_HEIGHT_M = 25;

const flat = (c: unknown): number[][] => (typeof (c as number[])[0] === "number" ? [c as number[]] : (c as unknown[]).flatMap(flat));

function toSegment(p: Local, a: Local, b: Local): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
}

/** Une eau qui contient plus de la moitié du parcours est fausse (une lagune coupée à l'emprise, dont les îles ne sont pas
 *  des trous) : on ne marche pas sur l'eau. */
export function coversRoute([outer, ...holes]: readonly Pt[][], loop: readonly LonLat[]): boolean {
  const wet = loop.filter((p) => inRing(p as Pt, outer as Pt[]) && !holes.some((h) => inRing(p as Pt, h))).length;
  return wet > loop.length / 2;
}

/** Les entités visibles du tracé `loop`. */
export function visibleFrom<F extends Feature>(features: readonly F[], loop: readonly LonLat[]): F[] {
  const origin = loop[0] as LonLat;
  const line = loop.map((p) => toLocalMetres(origin, p) as Local);
  const distance = (p: Local): number => Math.min(...line.slice(1).map((b, i) => toSegment(p, line[i] as Local, b)));
  return features.filter(({ properties, geometry }) => {
    if (properties.kind === "water" && geometry.type === "Polygon" && coversRoute(geometry.coordinates as Pt[][], loop)) return false;
    const reach = KEEP_M[properties.kind];
    if (reach === undefined) return true;
    const limit = Math.max(reach, (properties.heightM ?? 0) * PER_HEIGHT_M);
    return flat(geometry.coordinates).some((c) => distance(toLocalMetres(origin, [c[0] as number, c[1] as number]) as Local) <= limit);
  });
}

/** L'extrait allégé, dans la même forme : une entité par ligne. */
export function pruneText(text: string, loop: readonly LonLat[]): string {
  const { features, ...head } = JSON.parse(text) as { features: Feature[] };
  return `${JSON.stringify(head).slice(0, -1)},"features":[\n${visibleFrom(features, loop).map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`;
}
