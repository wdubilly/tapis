// npm run relief -- <ville> [<ville>…] : ajoute à une ville déjà créée son relief, la pente que le tapis suit pendant la marche
// et le relief de toute la ville (champs `properties.profile` et `properties.terrain` de son tracé `data/<ville>-boucle.json`), sans refaire son extrait OpenStreetMap.
import type { CityDescription } from "./cities.ts";
import { loopFileOf } from "./cities.ts";
import type { Files } from "./materials-run.ts";
import { BIG_AREA_M2, sleep } from "./relief.ts";
/** Le catalogue des villes, où s'écrit le dénivelé de chaque boucle. */
export const CATALOG_FILE = "data/villes.json";
import { reliefOf } from "./terrain-grid.ts";
import { catalogText } from "./city-args.ts";
import { toLocalMetres, type LonLat } from "../../ville/js/route/geo.js";

/** La ligne du rapport d'une ville : longueur du profil, pentes extrêmes et part du parcours qui monte. */
export function summaryOf(key: string, grades: readonly number[]): string {
  const climbs = grades.filter((g) => g >= 2).length;
  return `${key} : ${String(grades.length)} points, pente de ${String(Math.min(...grades))} à ${String(Math.max(...grades))} %, ${String(Math.round((climbs / grades.length) * 100))} % du parcours à 2 % ou plus`;
}

/** Le dénivelé positif du parcours (m), d'après son profil : la somme des montées, pas après pas ; affiché sur la carte de la ville. */
export const climbOf = (profile: { stepM: number; grades: readonly number[] }): number =>
  Math.round((profile.grades.reduce((sum, g) => sum + Math.max(0, g), 0) * profile.stepM) / 100);

/** Une montée plus courte (pas de 10 m) n'est qu'un pont ou une rampe : elle ne fait pas une ville vallonnée. */
export const HILL_MIN_STEPS = 3;
/** Les montées soutenues seules (m) : ce que lit le terrain de la carte (src/villes.js), sans les ponts de Venise. */
export function hillOf(profile: { stepM: number; grades: readonly number[] }): number {
  let [sum, run, len] = [0, 0, 0];
  for (const g of [...profile.grades, 0]) {
    if (g > 0) [run, len] = [run + g, len + 1];
    else { if (len >= HILL_MIN_STEPS) sum += run; [run, len] = [0, 0]; }
  }
  return Math.round((sum * profile.stepM) / 100);
}

/** Les contours des grands bâtiments de l'extrait (plus de BIG_AREA_M2 au sol) : le modèle d'altitude y voit leur toit. */
export function bigBuildings(extract: string): LonLat[][] {
  const { features } = JSON.parse(extract) as { features: { properties: { kind: string }; geometry: { type: string; coordinates: LonLat[][] } }[] };
  return features.filter((f) => f.properties.kind === "building" && f.geometry.type === "Polygon").map((f) => f.geometry.coordinates[0] as LonLat[]).filter((ring) => {
    const pts = ring.map((p) => toLocalMetres(ring[0] as LonLat, p));
    return Math.abs(pts.slice(1).reduce((s, b, i) => s + (pts[i] as { x: number }).x * b.z - b.x * (pts[i] as { z: number }).z, 0)) / 2 > BIG_AREA_M2;
  });
}

/** Calcule et écrit le relief des villes demandées ; rend le rapport. */
export async function addRelief(fetchFn: typeof fetch, files: Files, catalog: Readonly<Record<string, CityDescription>>, keys: readonly string[], wait = sleep): Promise<string> {
  if (keys.length === 0) throw new Error("relief : donner au moins un identifiant de ville");
  const lines: string[] = [];
  const climbs: Record<string, CityDescription> = { ...catalog };
  for (const key of keys) {
    const city = catalog[key];
    if (!city) throw new Error(`relief : « ${key} » n'est pas dans data/villes.json`);
    const path = loopFileOf(city);
    const loop = JSON.parse(files.read(path)) as { properties: Record<string, unknown>; geometry: { coordinates: [number, number][] } };
    const { profile, terrain } = await reliefOf(fetchFn, loop.geometry.coordinates, city.bbox, city.userAgent, wait, bigBuildings(files.read(city.file)));
    Object.assign(loop.properties, { profile, terrain });
    files.write(path, `${JSON.stringify(loop)}\n`);
    lines.push(summaryOf(key, profile.grades));
    climbs[key] = { ...city, climbM: climbOf(profile), hillM: hillOf(profile) };
  }
  files.write(CATALOG_FILE, catalogText(climbs));   // le dénivelé des cartes, à jour avec le relief
  return lines.join("\n");
}
