// npm run relief -- <ville> [<ville>…] : ajoute à une ville déjà créée son relief, la pente que le tapis suit pendant la marche
// (champ `properties.profile` de son tracé `data/<ville>-boucle.json`), sans refaire son extrait OpenStreetMap.
import type { CityDescription } from "./cities.ts";
import { loopFileOf } from "./cities.ts";
import type { Files } from "./materials-run.ts";
import { reliefOf, sleep } from "./relief.ts";

/** La ligne du rapport d'une ville : longueur du profil, pentes extrêmes et part du parcours qui monte. */
export function summaryOf(key: string, grades: readonly number[]): string {
  const climbs = grades.filter((g) => g >= 2).length;
  return `${key} : ${String(grades.length)} points, pente de ${String(Math.min(...grades))} à ${String(Math.max(...grades))} %, ${String(Math.round((climbs / grades.length) * 100))} % du parcours à 2 % ou plus`;
}

/** Calcule et écrit le relief des villes demandées ; rend le rapport. */
export async function addRelief(fetchFn: typeof fetch, files: Files, catalog: Readonly<Record<string, CityDescription>>, keys: readonly string[], wait = sleep): Promise<string> {
  if (keys.length === 0) throw new Error("relief : donner au moins un identifiant de ville");
  const lines: string[] = [];
  for (const key of keys) {
    const city = catalog[key];
    if (!city) throw new Error(`relief : « ${key} » n'est pas dans data/villes.json`);
    const path = loopFileOf(city);
    const loop = JSON.parse(files.read(path)) as { properties: Record<string, unknown>; geometry: { coordinates: [number, number][] } };
    const profile = await reliefOf(fetchFn, loop.geometry.coordinates, city.bbox, city.userAgent, wait);
    loop.properties["profile"] = profile;
    files.write(path, `${JSON.stringify(loop)}\n`);
    lines.push(summaryOf(key, profile.grades));
  }
  return lines.join("\n");
}
