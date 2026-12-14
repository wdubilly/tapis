// Le relief d'un parcours de ville : la pente que le tapis suit pendant la marche. Les altitudes viennent des tuiles de terrain
// libres d'AWS (seules les tuiles du tracé sont demandées), lissées pour gommer le bruit du modèle ;
// chaque pont d'OpenStreetMap ajoute sa bosse (montée puis descente), que les 90 m du modèle ne voient pas.
import { distanceM, toLocalMetres, type LonLat } from "../../ville/js/route/geo.js";
import type { Box } from "./osm-rings.ts";
import { readPng, type Image } from "./png-read.ts";

export const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
/** Un point du profil tous les 10 m : un pont de Venise (20 m) en compte deux ou trois. */
export const STEP_M = 10;
/** Rayons du lissage (en points) : médiane contre les pics isolés, puis moyenne sur ±60 m. */
const MEDIAN_RADIUS = 3;
const MEAN_RADIUS = 6;
/** Pente maximale suivie, en % : au-delà, un tapis grimpe trop vite ou ne descend pas. */
export const MAX_GRADE = 8;
/** Un point à moins de 4 m d'un pont est sur le pont ; la bosse monte de 10 % de sa longueur, 3 m au plus. */
const BRIDGE_NEAR_M = 4;
const BRIDGE_RISE = 0.1;
const BRIDGE_MAX_RISE_M = 3;

export interface Profile { stepM: number; grades: number[]; source: string }

/** Des points tous les `stepM` mètres le long du tracé (longitude, latitude), le premier compris. */
export function samplesAlong(loop: readonly LonLat[], stepM = STEP_M): LonLat[] {
  const out: LonLat[] = [loop[0] as LonLat];
  let carry = 0;
  for (let i = 1; i < loop.length; i++) {
    const [a, b] = [loop[i - 1] as LonLat, loop[i] as LonLat];
    const length = distanceM(a, b);
    for (let at = stepM - carry; at <= length; at += stepM) {
      const t = at / length;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    carry = (carry + length) % stepM;
  }
  return out;
}

/** Les tuiles de terrain libres d'AWS (format Terrarium), celles du relief des tracés GPX de l'appli (src/terrain.js) : sans
 *  limite de demandes ; zoom 14, un pixel de 7 à 10 m. Aux États-Unis, le sol nu (3DEP) : les gratte-ciel n'y sont pas. */
export const DEM_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
export const DEM_ZOOM = 14;
const TILE_PX = 256;

/** Position en pixels du monde (Web Mercator) au zoom des tuiles. */
export function worldPixel([lon, lat]: LonLat): [number, number] {
  const n = TILE_PX * 2 ** DEM_ZOOM, s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}

/** Altitude interpolée entre les quatre pixels voisins (Terrarium : rouge × 256 + vert + bleu / 256 − 32768 m). */
export function heightIn(image: Image, px: number, py: number): number {
  const clamp = (v: number, a: number, b: number): number => Math.min(Math.max(v, a), b);
  const [x, y] = [clamp(Math.floor(px - 0.5), 0, TILE_PX - 2), clamp(Math.floor(py - 0.5), 0, TILE_PX - 2)];
  const [fx, fy] = [clamp(px - 0.5 - x, 0, 1), clamp(py - 0.5 - y, 0, 1)];
  const h = (i: number, j: number): number => {
    const at = ((y + j) * TILE_PX + x + i) * 4, d = image.rgba;
    return (d[at] as number) * 256 + (d[at + 1] as number) + (d[at + 2] as number) / 256 - 32768;
  };
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}

/** Les altitudes (m) des points ; chaque tuile n'est chargée qu'une fois. */
export async function elevationsOf(fetchFn: typeof fetch, points: readonly LonLat[], userAgent: string): Promise<number[]> {
  const tiles = new Map<string, Promise<Image>>();
  const tile = async (tx: number, ty: number): Promise<Image> => {
    const response = await fetchFn(DEM_URL.replace("{z}", String(DEM_ZOOM)).replace("{x}", String(tx)).replace("{y}", String(ty)), { headers: { "User-Agent": userAgent } });
    if (!response.ok) throw new Error(`tuile de relief ${String(tx)}/${String(ty)} : réponse ${String(response.status)}`);
    return readPng(new Uint8Array(await response.arrayBuffer()));
  };
  return Promise.all(points.map(async (p) => {
    const [X, Y] = worldPixel(p), [tx, ty] = [Math.floor(X / TILE_PX), Math.floor(Y / TILE_PX)], key = `${String(tx)}/${String(ty)}`;
    if (!tiles.has(key)) tiles.set(key, tile(tx, ty));
    return heightIn(await (tiles.get(key) as Promise<Image>), X - tx * TILE_PX, Y - ty * TILE_PX);
  }));
}

export const OVERPASS_RETRIES = 5;
export const OVERPASS_PAUSE_MS = 60_000;
export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Les ponts des voies de l'emprise, en lignes (longitude, latitude). */
export async function bridgesOf(fetchFn: typeof fetch, bbox: Box, userAgent: string, wait = sleep): Promise<LonLat[][]> {
  const area = `(${String(bbox.south)},${String(bbox.west)},${String(bbox.north)},${String(bbox.east)})`;
  const ask = (): Promise<Response> => fetchFn(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: `[out:json][timeout:60];way["highway"]["bridge"]["bridge"!="no"]${area};out geom;` }),
  });
  let response = await ask();
  // Overpass est souvent surchargé (429, 502, 504) : quelques essais espacés avant d'abandonner
  for (let k = 0; !response.ok && response.status !== 400 && k < OVERPASS_RETRIES; k++) {
    await wait(OVERPASS_PAUSE_MS);
    response = await ask();
  }
  if (!response.ok) throw new Error(`Overpass a répondu ${String(response.status)} : ponts indisponibles.`);
  const { elements } = (await response.json()) as { elements: { geometry?: { lat: number; lon: number }[] }[] };
  return elements.map((e) => (e.geometry ?? []).map((g): LonLat => [g.lon, g.lat])).filter((line) => line.length >= 2);
}

const toSegment = (p: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): number => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
};

/** Pour chaque point du profil : est-il sur un pont ? */
export function onBridge(samples: readonly LonLat[], bridges: readonly LonLat[][]): boolean[] {
  const origin = samples[0] as LonLat;
  const lines = bridges.map((line) => line.map((p) => toLocalMetres(origin, p)));
  return samples.map((s) => {
    const p = toLocalMetres(origin, s);
    return lines.some((line) => line.slice(1).some((b, i) => toSegment(p, line[i] as { x: number; z: number }, b) <= BRIDGE_NEAR_M));
  });
}

const around = (values: readonly number[], i: number, radius: number): number[] => values.slice(Math.max(0, i - radius), i + radius + 1);
const median = (values: readonly number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] as number;
const mean = (values: readonly number[]): number => values.reduce((s, v) => s + v, 0) / values.length;
const round = (grade: number): number => Math.round(Math.max(-MAX_GRADE, Math.min(MAX_GRADE, grade)) * 2) / 2 + 0;

/** La pente (%) en chaque point : celle du relief lissé, plus celle des bosses de pont ; plafonnée, arrondie au demi-point. */
export function gradesOf(elevations: readonly number[], bridge: readonly boolean[], stepM = STEP_M): number[] {
  const medians = elevations.map((_, i) => median(around(elevations, i, MEDIAN_RADIUS)));
  const smooth = medians.map((_, i) => mean(around(medians, i, MEAN_RADIUS)));
  const last = smooth.length - 1;
  const grades = smooth.map((_, i) => (((smooth[Math.min(last, i + 1)] as number) - (smooth[Math.max(0, i - 1)] as number)) / (stepM * (i === 0 || i === last ? 1 : 2))) * 100);
  for (let i = 0; i < bridge.length; i++) {
    if (!bridge[i] || bridge[i - 1]) continue;
    let end = i;
    while (bridge[end + 1]) end++;
    const span = end - i + 2, length = span * stepM, rise = Math.min(BRIDGE_MAX_RISE_M, length * BRIDGE_RISE);
    for (let k = i; k <= end; k++) grades[k] = (grades[k] as number) + ((rise * Math.PI) / length) * Math.cos((Math.PI * (k - i + 1)) / span) * 100;
  }
  return grades.map(round);
}

/** Le profil d'un tracé : altitudes, ponts et pentes. */
export async function reliefOf(fetchFn: typeof fetch, loop: readonly LonLat[], bbox: Box, userAgent: string, wait = sleep): Promise<Profile> {
  const samples = samplesAlong(loop);
  const [elevations, bridges] = [await elevationsOf(fetchFn, samples, userAgent), await bridgesOf(fetchFn, bbox, userAgent, wait)];
  return { stepM: STEP_M, grades: gradesOf(elevations, onBridge(samples, bridges)), source: "tuiles de terrain AWS (Terrarium) et ponts © OpenStreetMap" };
}
