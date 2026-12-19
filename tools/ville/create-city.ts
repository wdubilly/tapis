// La commande unique de création d'un itinéraire (hors casque, réseau permis ici seulement : Overpass, Panoramax, Mapillary,
// ambientCG) : extrait OpenStreetMap, tracé de boucle, puis couleurs relevées sur des photos de rue et bibliothèque de
// matériaux, sans code propre à la ville. Lancée par `npm run city -- <identifiant> [options]` (options : city-args.ts) ;
// MAPILLARY_TOKEN, facultatif, se lit dans l'environnement et n'est jamais écrit ni affiché (SEC-007).
import { readFileSync, readdirSync } from "node:fs";
import { basename } from "node:path";
import { extractCity, loopFileOf, type CityDescription } from "./cities.ts";
import { catalogText, parseCityArgs } from "./city-args.ts";
import { labelOf, providedLabel, regionColours, sourcedColours, type PhotoImage } from "./city-colours.ts";
import { areaFor } from "./materials-areas.ts";
import { DISK, download, readPhoto, writeLibrary, type Colours, type Files } from "./materials-run.ts";
import { distanceM, type LonLat } from "../../ville/js/route/geo.js";
import { nearBuildings } from "./photo-near.ts";
import { searchPhotos, type PhotoSearch } from "./photo-search.ts";
import { pruneText } from "./prune.ts";
import { loopOf, loopText } from "./route-loop.ts";
import { reliefOf } from "./terrain-grid.ts";
import { bigBuildings, climbOf, hillOf, summaryOf } from "./relief-run.ts";

export interface Disk extends Files {
  readBytes(path: string): Uint8Array;
  list(dir: string): string[];
}

export const REAL_DISK: Disk = { ...DISK, readBytes: (path) => readFileSync(path), list: (dir) => readdirSync(dir) };

export interface Deps {
  fetchFn: typeof fetch;
  disk: Disk;
  token: string | undefined;
  /** L'attente entre deux requêtes de photos : les services publics ne se martèlent pas. */
  pause: () => Promise<void>;
}

const CATALOG = "data/villes.json";
const PAUSE_MS = 1500;

/** Le message d'une erreur réseau, avec le code de sa cause (`fetch failed` seul ne dit rien). */
export const causeOf = (error: unknown): string => {
  const { message, cause } = error as Error & { cause?: { code?: string } };
  return cause?.code === undefined ? message : `${message} (${cause.code})`;
};

const providedPhotos = (disk: Disk, dir: string): PhotoImage[] =>
  disk.list(dir).filter((f) => /\.jpe?g$/i.test(f)).sort().map((f) => ({ label: providedLabel(basename(f)), image: readPhoto(disk.readBytes(`${dir}/${f}`)) }));

/** Une vignette illisible (service lent ou en échec) ne perd pas la ville : elle est écartée et comptée dans `lost`. */
async function coloursFor(deps: Deps, city: CityDescription, search: PhotoSearch, photosDir: string | undefined, lost: string[]): Promise<Colours> {
  const images = photosDir === undefined ? [] : providedPhotos(deps.disk, photosDir);
  const provided = images.length;
  for (const photo of search.photos) {
    try {
      images.push({ label: labelOf(photo), image: readPhoto(await download(deps.fetchFn, photo.thumb, city.userAgent)) });
    } catch (error) {
      lost.push(`vignette ${photo.source} ${photo.id} écartée : ${causeOf(error)}`);
    }
  }
  // des photos sans aucun pixel de façade (feuillage seul) ne donnent pas de couleur : la palette de la région prend le relais
  const seen = images.length > 0 ? sourcedColours(images) : [];
  if (seen.length > 0) return { source: "photos", note: `${String(images.length)} photo(s) dont ${String(provided)} fournie(s) par le demandeur`, list: seen };
  const [lat, lon] = city.route.points[0] as number[];
  const { region, list } = regionColours([lon as number, lat as number]);
  return { source: "provisoire", note: `${images.length > 0 ? "aucune façade sur les photos" : "aucune photo, même à 1 km du tracé"} : palette de la région « ${region} » (APP-008)`, list };
}

/** Au-delà, l'extrait pèse trop pour un téléphone (le test des façades le refuse aussi). */
export const MAX_EXTRACT_BYTES = 3_000_000;
/** Le contrôle d'une ville : longueur, bâtiments, gradins et poids, avec une alerte pour ce qui semble raté. */
export function checksOf(lengthKm: number, extract: string): string[] {
  const features = (JSON.parse(extract) as { features: { properties: { kind: string; minHeightM?: number } }[] }).features;
  const buildings = features.filter((f) => f.properties.kind === "building");
  const parts = buildings.filter((f) => (f.properties.minHeightM ?? 0) > 0).length;
  const bytes = Buffer.byteLength(extract);
  return [
    `parcours de ${String(lengthKm)} km${lengthKm < 1 ? " — ALERTE : très court, vérifier le départ, les étapes et l'arrivée" : ""}`,
    `${String(buildings.length)} bâtiments dont ${String(parts)} parties en hauteur${buildings.length < 50 ? " — ALERTE : peu de bâtiments, emprise trop petite ?" : ""}`,
    `extrait de ${String(Math.round(bytes / 1024))} Ko${bytes > MAX_EXTRACT_BYTES ? " — ALERTE : trop lourd, réduire l'emprise ou le tracé" : ""}`,
  ];
}

/** Le rapport : ce que la commande a écrit, la recherche de photos par rayon, et pour chaque couleur d'où elle vient. */
export function reportOf(city: CityDescription, search: PhotoSearch, colours: Colours, written: readonly string[], lost: readonly string[] = [], checks: readonly string[] = []): string {
  const lines = [`# ${city.name} (${city.itinerary})`, "", ...(checks.length > 0 ? ["Contrôle :", ...checks.map((c) => `- ${c}`), ""] : []), "Fichiers écrits :", ...written.map((f) => `- ${f}`), "", "Recherche de photos de rue :", ...search.notes.map((n) => `- ${n}`)];
  if (lost.length > 0) lines.push(`- ${String(lost.length)} vignette(s) non lue(s) :`, ...lost.map((l) => `  - ${l}`));
  lines.push(search.radiusM === null ? "- aucune photo retrouvée, même à 1 km du tracé" : `- retenues à moins de ${String(search.radiusM)} m du tracé`, "", `Couleurs (${colours.source} : ${colours.note}) :`);
  for (const c of colours.list) lines.push(`- ${c.hex} (${String(Math.round(c.share * 100))} %) — ${c.from ?? "origine non dite"}`);
  return lines.join("\n");
}

/** Crée la ville : extrait, boucle, photos, couleurs, textures et bibliothèque ; rend le rapport. Rien n'est écrit tant que tout n'est pas prêt. */
export async function createCity(deps: Deps, city: CityDescription, photosDir?: string, catalogOf?: (city: CityDescription) => string): Promise<string> {
  const { disk } = deps;
  const staged: Record<string, string> = {};
  const text = await extractCity(deps.fetchFn, city);
  const { points, return: back } = city.route;
  const loop = loopOf(JSON.parse(text) as Parameters<typeof loopOf>[0], points, back);
  staged[city.file] = pruneText(text, loop);
  // le relief (pente suivie par le tapis) : un service absent n'empêche pas la ville, `npm run relief` le rattrapera
  const relief = await reliefOf(deps.fetchFn, loop, city.bbox, city.userAgent, deps.pause, bigBuildings(staged[city.file] as string)).then((p) => ({ p, note: `relief : ${summaryOf(city.itinerary, p.profile.grades)}` }), (e: unknown) => ({ p: {}, note: `relief indisponible (${causeOf(e)}) — ALERTE : relancer npm run relief -- ${city.itinerary}` }));
  staged[loopFileOf(city)] = loopText(city.name, points, back, city.file, loop, relief.p);
  const lengthKm = Math.round(loop.slice(1).reduce((sum, p, i) => sum + distanceM(loop[i] as LonLat, p), 0) / 10) / 100;
  const climb = "profile" in relief.p ? { climbM: climbOf(relief.p.profile), hillM: hillOf(relief.p.profile) } : {};
  if (catalogOf) staged[CATALOG] = catalogOf({ ...city, lengthKm, ...climb });
  const area = areaFor(city);
  const search = nearBuildings(await searchPhotos(deps.fetchFn, loop, city.userAgent, deps.token, deps.pause), JSON.parse(staged[city.file] as string) as Parameters<typeof nearBuildings>[1]);
  staged[area.photos] = `${JSON.stringify(search.photos, null, 1)}\n`;
  const lost: string[] = [];
  const colours = await coloursFor(deps, city, search, photosDir, lost);
  await writeLibrary(deps.fetchFn, city.itinerary, area, colours, { ...disk, write: (path, content) => { staged[path] = content; } });
  // Sur une ligne, sauf le catalogue, relu à la main : les données d'une ville ne comptent pas comme du code.
  for (const [path, content] of Object.entries(staged)) if (path !== CATALOG) staged[path] = `${JSON.stringify(JSON.parse(content))}\n`;
  for (const [path, content] of Object.entries(staged)) disk.write(path, content);
  const written = Object.entries(staged).map(([path, content]) => `${path} (${String(Math.round(Buffer.byteLength(content) / 1024))} Ko)`);
  return reportOf(city, search, colours, written, lost, [...checksOf(lengthKm, staged[city.file] as string), relief.note]);
}

/** Les moyens réels de la commande : le réseau, le disque et le jeton Mapillary de l'environnement (facultatif). */
export const realDeps = (env: Record<string, string | undefined>): Deps => ({
  fetchFn: fetch, disk: REAL_DISK, token: env["MAPILLARY_TOKEN"], pause: () => new Promise((resolve) => setTimeout(resolve, PAUSE_MS)),
});

/** Le point d'entrée de `npm run city` : lit les options, crée la ville, et écrit son entrée du catalogue (longueur de la boucle comprise) ; sur échec, rien n'est écrit. */
export async function main(argv: readonly string[], deps: Deps): Promise<string> {
  const catalog = JSON.parse(deps.disk.read(CATALOG)) as Record<string, CityDescription>;
  const request = parseCityArgs(argv, catalog);
  const catalogOf = (city: CityDescription): string => catalogText({ ...catalog, [request.key]: city });
  const started = Date.now();
  try {
    const report = await createCity(deps, request.city, request.photosDir, catalogOf);
    return `${report}\n\nDurée : ${String(Math.round((Date.now() - started) / 1000))} s`;
  } catch (error) {
    throw new Error(`création de ville interrompue, rien n'a été écrit : ${causeOf(error)}`, { cause: error });
  }
}
