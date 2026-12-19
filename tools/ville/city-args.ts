// La ligne de commande de la création d'une ville : lecture des options et écriture de l'entrée dans `data/villes.json`.
//   npm run city -- <identifiant>                  rejoue une ville déjà décrite (les quatre itinéraires existants)
//   npm run city -- <identifiant> --nom "<nom>" [--emprise <sud,ouest,nord,est>] --depart <lat,lon> --arrivee <lat,lon>
//                   [--via <lat,lon>]... [--retour aller-retour|boucle] [--libelle "<titre de carte>"] [--libelle-en "<titre anglais>"] [--lieu "<ligne de carte>"]
//                   [--photos <dossier>]
import type { CityDescription, Retour } from "./cities.ts";

export interface CityRequest {
  key: string;
  city: CityDescription;
  /** Le dossier de photos fournies par le demandeur, lu sur le disque, hors dépôt. */
  photosDir: string | undefined;
  /** Vrai si l'entrée de `data/villes.json` est créée ou changée par cette demande. */
  described: boolean;
}

const fail = (why: string): never => {
  throw new Error(`création de ville : ${why}`);
};

const numbers = (text: string, count: number, what: string): number[] => {
  const values = text.split(",").map((v) => Number(v.trim()));
  return values.length === count && values.every(Number.isFinite) ? values : fail(`${what} attendu en ${String(count)} nombres séparés par des virgules, reçu « ${text} »`);
};

const point = (text: string, what: string): number[] => {
  const [lat, lon] = numbers(text, 2, what) as [number, number];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [lat, lon] : fail(`${what} hors du globe : « ${text} » (latitude, longitude)`);
};

function flagsOf(args: readonly string[]): Map<string, string[]> {
  const flags = new Map<string, string[]>();
  for (let i = 0; i < args.length; i += 2) {
    const [name, value] = [args[i] as string, args[i + 1]];
    if (!name.startsWith("--") || value === undefined) fail(`option « ${name} » inconnue ou sans valeur`);
    flags.set(name, [...(flags.get(name) ?? []), value as string]);
  }
  return flags;
}

/** Marge autour du tracé quand l'emprise n'est pas donnée : les façades et les rues voisines restent dans la ville. */
export const MARGIN_M = 250;
const METRES_PER_DEGREE = 111_320;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
/** La zone (sud, ouest, nord, est) qui couvre les points (latitude, longitude), élargie de `marginM` mètres. */
export function boxAround(points: readonly number[][], marginM: number): number[] {
  const lats = points.map((p) => p[0] as number), lons = points.map((p) => p[1] as number);
  const dLat = marginM / METRES_PER_DEGREE, dLon = marginM / (METRES_PER_DEGREE * Math.cos((Math.max(...lats) * Math.PI) / 180));
  return [round4(Math.min(...lats) - dLat), round4(Math.min(...lons) - dLon), round4(Math.max(...lats) + dLat), round4(Math.max(...lons) + dLon)];
}

/** La demande : l'identifiant, la ville (décrite par les options, sinon lue dans le catalogue) et le dossier de photos fournies. */
export function parseCityArgs(argv: readonly string[], catalog: Readonly<Record<string, CityDescription>>): CityRequest {
  const [key, ...rest] = argv;
  if (key === undefined || !/^[a-z0-9][a-z0-9-]*$/.test(key)) return fail("un identifiant de ville est demandé (minuscules, chiffres et tirets)");
  const flags = flagsOf(rest);
  const one = (name: string): string | undefined => flags.get(name)?.[0];
  for (const name of flags.keys()) if (!["--nom", "--emprise", "--depart", "--arrivee", "--via", "--retour", "--libelle", "--libelle-en", "--lieu", "--photos"].includes(name)) fail(`option « ${name} » inconnue`);
  const photosDir = one("--photos");
  const known = catalog[key];
  const described = ["--nom", "--emprise", "--depart", "--arrivee", "--via", "--retour", "--libelle", "--libelle-en", "--lieu"].some((n) => flags.has(n));
  if (!described) return { key, city: known ?? fail(`« ${key} » n'est pas décrite dans data/villes.json : donner --nom, --emprise, --depart et --arrivee`), photosDir, described };
  const name = one("--nom") ?? known?.name ?? fail("--nom est demandé");
  const box = flags.has("--emprise") ? numbers(one("--emprise") as string, 4, "l'emprise") : undefined;
  const route = known?.route.points;
  const from = flags.has("--depart") ? point(one("--depart") as string, "le départ") : route?.[0] ?? fail("--depart est demandé");
  const to = flags.has("--arrivee") ? point(one("--arrivee") as string, "l'arrivée") : route?.[route.length - 1] ?? fail("--arrivee est demandée");
  const via = flags.has("--via") ? (flags.get("--via") as string[]).map((v) => point(v, "l'étape")) : (route?.slice(1, -1) ?? []);
  // sans --emprise : celle de la ville déjà décrite, sinon la zone du tracé et sa marge
  const [south, west, north, east] = (box ?? (known ? [known.bbox.south, known.bbox.west, known.bbox.north, known.bbox.east] : boxAround([from, ...via, to], MARGIN_M))) as number[] as [number, number, number, number];
  if (south >= north || west >= east) fail("l'emprise doit aller du sud vers le nord et de l'ouest vers l'est");
  const back = one("--retour") ?? known?.route.return ?? "aller-retour";
  if (back !== "aller-retour" && back !== "boucle") fail("--retour vaut « aller-retour » ou « boucle »");
  const city: CityDescription = {
    ...known,
    itinerary: known?.itinerary ?? key,
    label: one("--libelle") ?? known?.label ?? name,
    labelEn: one("--libelle-en") ?? known?.labelEn ?? one("--libelle") ?? name,
    place: one("--lieu") ?? known?.place ?? `Itinéraire à pied : ${name}`,
    name,
    bbox: { south, west, north, east },
    userAgent: known?.userAgent ?? "city-extract/0.1",
    file: known?.file ?? `data/${key}.json`,
    route: { points: [from, ...via, to], return: back as Retour },
  };
  return { key, city, photosDir, described };
}

/** Le catalogue tel qu'il s'écrit : un champ par ligne (le dénivelé sur celle de la longueur), l'emprise et le tracé sur une seule, pour des diffs lisibles. */
export function catalogText(catalog: Readonly<Record<string, CityDescription>>): string {
  // trois lignes par ville (les noms, puis l'emprise, puis le tracé) : trente villes et plus tiennent sous les 200 lignes par fichier
  const city = (c: CityDescription): string => Object.entries(c).map(([field, value], i) => `${i === 0 ? "" : field === "bbox" || field === "route" ? ",\n    " : ", "}${JSON.stringify(field)}: ${JSON.stringify(value)}`).join("");
  return `{\n${Object.entries(catalog).map(([key, c]) => `  ${JSON.stringify(key)}: {${city(c)}}`).join(",\n")}\n}\n`;
}
