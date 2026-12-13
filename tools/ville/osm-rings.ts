// Géométrie des anneaux OpenStreetMap, pour l'extraction (gen-09, gen-10) : morceaux de contour mis bout à bout, découpe à
// l'emprise, et mer déduite du trait de côte (`natural=coastline` a toujours l'eau à droite de son sens de tracé).
export type Pt = number[];
export interface Box { south: number; west: number; north: number; east: number }

const same = (a: Pt | undefined, b: Pt | undefined): boolean => a?.[0] === b?.[0] && a?.[1] === b?.[1];
export const isClosed = (line: readonly Pt[]): boolean => line.length >= 4 && same(line[0], line[line.length - 1]);

/** Met bout à bout les lignes qui se touchent ; `reversible` : le sens ne compte pas (relations), sinon il est gardé (côte). */
export function joinLines(lines: readonly Pt[][], reversible: boolean): Pt[][] {
  const left = lines.filter((l) => l.length >= 2).map((l) => [...l]);
  const out: Pt[][] = [];
  while (left.length > 0) {
    let chain = left.shift() as Pt[];
    for (let grown = true; grown && !isClosed(chain);) {
      grown = false;
      for (const [i, l] of left.entries()) {
        const [head, tail] = [chain[0], chain[chain.length - 1]];
        if (same(tail, l[0])) chain = [...chain, ...l.slice(1)];
        else if (same(l[l.length - 1], head)) chain = [...l, ...chain.slice(1)];
        else if (reversible && same(tail, l[l.length - 1])) chain = [...chain, ...l.reverse().slice(1)];
        else if (reversible && same(l[0], head)) chain = [...l.reverse(), ...chain.slice(1)];
        else continue;
        left.splice(i, 1);
        grown = true;
        break;
      }
    }
    out.push(chain);
  }
  return out;
}

/** Un point est-il dans l'anneau (règle pair-impair) ? */
export function inRing([x, y]: Pt, ring: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i] as Pt, ring[j] as Pt] as [[number, number], [number, number]];
    if (yi > (y as number) !== yj > (y as number) && (x as number) < ((xj - xi) * ((y as number) - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** L'anneau découpé à l'emprise (Sutherland-Hodgman), refermé ; vide s'il est dehors. */
export function clipRing(ring: readonly Pt[], box: Box): Pt[] {
  let points = ring.slice(0, -1) as [number, number][];
  for (const [axis, limit, sign] of [[0, box.west, 1], [0, box.east, -1], [1, box.south, 1], [1, box.north, -1]] as const) {
    const depth = (p: [number, number]): number => (p[axis] - limit) * sign;
    points = points.flatMap((p, i) => {
      const prev = points[(i + points.length - 1) % points.length] as [number, number];
      const [a, b] = [depth(prev), depth(p)];
      const cross: [number, number] = [prev[0] + ((p[0] - prev[0]) * a) / (a - b), prev[1] + ((p[1] - prev[1]) * a) / (a - b)];
      return [...(a >= 0 !== b >= 0 ? [cross] : []), ...(b >= 0 ? [p] : [])];
    });
  }
  return points.length < 3 ? [] : [...points, points[0] as Pt];
}

/** Les parties d'une ligne dans l'emprise, coupées sur son bord. */
export function clipLine(line: readonly Pt[], box: Box): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  for (const [i, q] of line.slice(1).entries()) {
    const [x0, y0] = line[i] as [number, number];
    const [dx, dy] = [(q[0] as number) - x0, (q[1] as number) - y0];
    let [t0, t1] = [0, 1];
    for (const [d, room] of [[-dx, x0 - box.west], [dx, box.east - x0], [-dy, y0 - box.south], [dy, box.north - y0]] as const) {
      if (d === 0) { if (room < 0) t1 = -1; } else if (d < 0) t0 = Math.max(t0, room / d); else t1 = Math.min(t1, room / d);
    }
    if (t0 >= t1) { if (run.length > 0) runs.push(run); run = []; continue; }
    if (run.length === 0) run = [[x0 + dx * t0, y0 + dy * t0]];
    run.push(t1 === 1 ? q : [x0 + dx * t1, y0 + dy * t1]);
    if (t1 < 1) { runs.push(run); run = []; }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}

/** La place d'un point du bord, dans le sens des aiguilles d'une montre depuis le coin nord-ouest (0 à 4) ; null hors du bord. */
function borderAt([x, y]: Pt, b: Box): number | null {
  const [u, v] = [((x as number) - b.west) / (b.east - b.west), ((y as number) - b.south) / (b.north - b.south)];
  const near = (n: number): boolean => Math.abs(n) < 1e-9;
  if (near(v - 1)) return u;
  if (near(u - 1)) return 2 - v;
  if (near(v)) return 3 - u;
  return near(u) ? 3 + v : null;
}

/** La mer dans l'emprise : chaque polygone est [contour, ...îles] ; aucun trait de côte, aucune mer. */
export function seaPolygons(coast: readonly Pt[][], box: Box): Pt[][][] {
  const chains = joinLines(coast, false);
  const runs = chains.flatMap((chain) => {
    const parts = clipLine(chain, box);
    // Un contour fermé qui sort de l'emprise et y commence : sa fin se raccorde à son début.
    const [first, last] = [parts[0], parts[parts.length - 1]];
    if (parts.length > 1 && isClosed(chain) && same(first?.[0], last?.[last.length - 1])) return [...parts.slice(1, -1), [...(last as Pt[]), ...(first as Pt[]).slice(1)]];
    return parts;
  });
  const islands = runs.filter(isClosed);
  const open = runs.flatMap((line) => {
    const [from, to] = [borderAt(line[0] as Pt, box), borderAt(line[line.length - 1] as Pt, box)];
    return from === null || to === null ? [] : [{ line, from, to }];
  });
  const corners: Pt[] = [[box.west, box.north], [box.east, box.north], [box.east, box.south], [box.west, box.south]];
  const seas: Pt[][] = [];
  while (open.length > 0) {
    const start = open.shift() as (typeof open)[number];
    const ring = [...start.line];
    for (let at = start.to; ;) {
      const ahead = (s: number): number => (s - at + 4) % 4;
      const next = open.reduce((best, r) => (ahead(r.from) < ahead(best.from) ? r : best), start);
      const turn = ahead(next.from);
      for (let c = 1; c <= 4; c++) { const corner = Math.floor(at) + c; if (corner - at < turn) ring.push(corners[corner % 4] as Pt); }
      if (next === start) break;
      ring.push(...next.line);
      open.splice(open.indexOf(next), 1);
      at = next.to;
    }
    seas.push([...ring, ring[0] as Pt]);
  }
  return seas.map((sea) => [sea, ...islands.filter((i) => inRing(i[0] as Pt, sea))]);
}
