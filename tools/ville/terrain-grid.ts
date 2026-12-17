// Le relief de toute la ville (gen-16), pas seulement la pente du tracé : une grille de hauteurs sur l'emprise de l'extrait, lue
// dans les mêmes tuiles de terrain que le profil. Le modèle voit les toits et la cime des arbres : le plus bas alentour, puis la
// moyenne, n'en gardent que le sol. Près du tracé, la grille est recalée sur les altitudes du profil (ponts compris) : on marche
// sur le sol qu'on voit. Hauteurs en décimètres au-dessus du départ, dans le repère de la ville (x à l'est, z au sud).
import { toLocalMetres, type LonLat } from "../../ville/js/route/geo.js";
import { heightSampler } from "../../ville/js/city/terrain.js";
import type { Box } from "./osm-rings.ts";
import { BIG_NEAR_M, PROFILE_SOURCE, STEP_M, bridgeOver, bridgesOf, elevationsOf, gradesOf, nearRings, onBridge, samplesAlong, sleep, smoothedOf, type Profile } from "./relief.ts";

/** Un nœud tous les 20 m, 160 au plus par côté (les grandes emprises ont des mailles plus larges). */
export const GRID_STEP_M = 20;
export const MAX_NODES = 160;
/** Rayons du plus bas alentour et de la moyenne (m) : un bâtiment ou un bosquet de 40 m disparaît. */
const FLOOR_M = 20;
const MEAN_M = 40;
/** Recalage sur le tracé : entier jusqu'à 15 m, nul au-delà de 45 m. */
export const PIN_FULL_M = 15;
export const PIN_M = 45;
export const SEA_LEVEL_M = 0;

export interface Grid { stepM: number; x0: number; z0: number; cols: number; rows: number }
export interface Terrain extends Grid { h: number[]; source: string }
interface Pt { x: number; z: number }

const RAD = Math.PI / 180, EARTH_RADIUS_M = 6_371_000;
/** L'inverse de toLocalMetres. */
export const fromLocal = (origin: LonLat, p: Pt): LonLat => [origin[0] + p.x / (RAD * EARTH_RADIUS_M * Math.cos(origin[1] * RAD)), origin[1] - p.z / (RAD * EARTH_RADIUS_M)];

/** La grille qui couvre l'emprise, dans le repère du départ, et ses nœuds en longitude, latitude (ligne par ligne, du nord au sud). */
export function gridOf(origin: LonLat, bbox: Box): Grid & { points: LonLat[] } {
  const [nw, se] = [toLocalMetres(origin, [bbox.west, bbox.north]), toLocalMetres(origin, [bbox.east, bbox.south])];
  const stepM = Math.max(GRID_STEP_M, Math.ceil(Math.max(se.x - nw.x, se.z - nw.z) / (MAX_NODES - 1)));
  const [cols, rows] = [Math.max(2, Math.ceil((se.x - nw.x) / stepM) + 1), Math.max(2, Math.ceil((se.z - nw.z) / stepM) + 1)];
  const grid = { stepM, x0: Math.round(nw.x * 10) / 10, z0: Math.round(nw.z * 10) / 10, cols, rows };
  const points: LonLat[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) points.push(fromLocal(origin, { x: grid.x0 + i * stepM, z: grid.z0 + j * stepM }));
  return { ...grid, points };
}

/** Un filtre carré de rayon `r` nœuds (le plus bas, ou la moyenne), en deux passes : lignes puis colonnes. */
export function filtered(values: readonly number[], cols: number, rows: number, r: number, pick: (around: number[]) => number): number[] {
  const pass = (src: readonly number[], along: (k: number, d: number) => number | undefined): number[] => src.map((_, k) => {
    const around: number[] = [];
    for (let d = -r; d <= r; d++) {
      const at = along(k, d);
      if (at !== undefined) around.push(src[at] as number);
    }
    return pick(around);
  });
  const row = pass(values, (k, d) => { const i = (k % cols) + d; return i >= 0 && i < cols ? k + d : undefined; });
  return pass(row, (k, d) => { const j = Math.floor(k / cols) + d; return j >= 0 && j < rows ? k + d * cols : undefined; });
}
const lowest = (v: number[]): number => Math.min(...v);
const mean = (v: number[]): number => v.reduce((s, x) => s + x, 0) / v.length;

/** La grille recalée : près du tracé, chaque nœud prend l'altitude du profil (moyenne pondérée par la proximité), à plat en
 *  travers comme une route taillée dans le flanc ; au-delà de 15 m, il rejoint peu à peu le relief, qui monte ou descend sur le côté. */
export function pinned(grid: Grid, heights: readonly number[], route: readonly Pt[], along: readonly number[]): number[] {
  return heights.map((h, k) => {
    const node = { x: grid.x0 + (k % grid.cols) * grid.stepM, z: grid.z0 + Math.floor(k / grid.cols) * grid.stepM };
    let [sum, weight, nearest] = [0, 0, Infinity];
    route.forEach((p, n) => {
      const d = Math.hypot(p.x - node.x, p.z - node.z);
      nearest = Math.min(nearest, d);
      if (d < PIN_M) [sum, weight] = [sum + (along[n] as number) * (PIN_M - d), weight + PIN_M - d];
    });
    const share = Math.min(1, Math.max(0, (PIN_M - nearest) / (PIN_M - PIN_FULL_M)));
    return weight > 0 ? h + (sum / weight - h) * share : h;
  });
}

/** Le relief de la ville : grille lissée, recalée sur le tracé, au-dessus du départ (altitude du profil au premier point). */
export function terrainOf(grid: Grid, raw: readonly number[], route: readonly Pt[], profile: readonly number[], deck: readonly boolean[] = []): Terrain {
  const floorR = Math.round(FLOOR_M / grid.stepM), meanR = Math.max(1, Math.round(MEAN_M / grid.stepM));
  // sur la mer ou une lagune, les tuiles donnent la profondeur du fond : le sol s'arrête au niveau de l'eau
  const ground = raw.map((h) => Math.max(SEA_LEVEL_M, h));
  const smooth = filtered(filtered(ground, grid.cols, grid.rows, floorR, lowest), grid.cols, grid.rows, meanR, mean);
  // le long d'une ruelle, le modèle voit encore les toits : hors des ponts, le tracé n'est pas plus haut que le sol alentour
  const at = heightSampler(grid, smooth);
  // un pont relie ses deux rives, une fois celles-ci ramenées au sol
  const along = bridgeOver(profile.map((v, k) => Math.min(v, at((route[k] as Pt).x, (route[k] as Pt).z))), deck);
  const base = along[0] as number;
  const h = pinned(grid, smooth, route, along).map((v) => Math.round((v - base) * 10) + 0);
  return { stepM: grid.stepM, x0: grid.x0, z0: grid.z0, cols: grid.cols, rows: grid.rows, h, source: "tuiles de terrain AWS (Terrarium)" };
}

/** Le profil du tracé (pente suivie par le tapis) et le relief de la ville, d'une seule lecture des tuiles. */
export async function reliefOf(fetchFn: typeof fetch, loop: readonly LonLat[], bbox: Box, userAgent: string, wait = sleep, big: readonly LonLat[][] = []): Promise<{ profile: Profile; terrain: Terrain }> {
  const origin = loop[0] as LonLat, samples = samplesAlong(loop), grid = gridOf(origin, bbox);
  const heights = await elevationsOf(fetchFn, [...samples, ...grid.points], userAgent);
  const bridge = onBridge(samples, await bridgesOf(fetchFn, bbox, userAgent, wait));
  const elevations = heights.slice(0, samples.length), doubtful = nearRings(samples, big, BIG_NEAR_M);
  const profile = { stepM: STEP_M, grades: gradesOf(elevations, bridge, STEP_M, doubtful), source: PROFILE_SOURCE };
  const route = samples.map((s) => toLocalMetres(origin, s));
  return { profile, terrain: terrainOf(grid, heights.slice(samples.length), route, smoothedOf(elevations, bridge, doubtful), bridge) };
}
