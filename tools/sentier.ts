// Ajoute un grand sentier (un GR d'OpenStreetMap) aux randonnées de l'appli, pour la grande traversée (src/traverse.js).
//   npm run sentier -- 409737 "GR 65 : du Puy-en-Velay à Conques" --fin Conques
// (un ou plusieurs numéros de relation, dans l'ordre ; un sentier découpé en tronçons est suivi tronçon par tronçon ; --fin coupe au village)
// Le tracé vient d'OpenStreetMap (relation de randonnée : ses chemins, mis bout à bout), les altitudes des tuiles de terrain
// d'AWS, comme pour les villes ; les villages traversés sont gardés en points nommés. Écrit gpx/<nom>.gpx, l'ajoute à la liste des
// exemples (src/samples.js) et redessine les aperçus (src/sample-shapes.js). À lancer sur son PC (OpenStreetMap n'est pas joignable
// partout), puis pousser une branche : le numéro de version se change avant la mise en ligne.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { distanceM, type LonLat } from "../ville/js/route/geo.js";
import { OVERPASS_MIRRORS, elevationsOf, samplesAlong, smoothedOf } from "./ville/relief.ts";

const UA = "Treadtrek/1.0 (https://treadtrek.club)";
/** Un point tous les 30 m : le tracé reste fidèle et le fichier léger (200 km ≈ 7 000 points). */
const STEP = 30;
/** Rôles d'une relation de randonnée à laisser de côté : variantes, accès, détours. */
const SKIP = new Set(["alternative", "approach", "excursion", "connection", "link"]);

interface Way { type: "way"; id: number; geometry: { lat: number; lon: number }[] }
interface Rel { type: "relation"; id: number; members: { type: string; ref: number; role: string }[] }
interface Place { type: "node"; lat: number; lon: number; tags: { name?: string } }
type El = Way | Rel | Place;

/** La demande à OpenStreetMap : les relations, leurs chemins (avec leur tracé) et les villages à moins de 300 m. */
export const queryOf = (ids: readonly number[]): string =>
  `[out:json][timeout:600];relation(id:${ids.join(",")})->.t;(.t;rel(r.t););->.r;way(r.r)->.w;.r out body;.w out geom;node(around.w:300)[place~"^(village|town|city)$"];out;`;
/** Les chemins d'une relation dans l'ordre, ses tronçons (sous-relations) dépliés à leur place. */
function waysOf(els: readonly El[], id: number, seen = new Set<number>()): { ref: number; role: string }[] {
  const rel = els.find((e): e is Rel => e.type === "relation" && e.id === id);
  if (!rel || seen.has(id)) return [];
  seen.add(id);
  return rel.members.flatMap((m) => m.type === "relation" ? (SKIP.has(m.role) ? [] : waysOf(els, m.ref, seen)) : m.type === "way" ? [m] : []);
}

/** Les chemins de la relation, dans l'ordre, retournés au besoin pour se suivre : une seule ligne (longitude, latitude). */
export function stitch(els: readonly El[], ids: readonly number[]): LonLat[] {
  const ways = new Map(els.filter((e): e is Way => e.type === "way").map((w) => [w.id, w.geometry.map((g): LonLat => [g.lon, g.lat])]));
  const order = ids.flatMap((id) => waysOf(els, id)).filter((m) => !SKIP.has(m.role) && ways.has(m.ref)).map((m) => ways.get(m.ref) as LonLat[]);
  const line: LonLat[] = [];
  for (const w of order) {
    if (!line.length) { line.push(...w); continue; }
    const end = line.at(-1) as LonLat, near = (p: LonLat) => distanceM(end, p);
    // le deuxième chemin dit aussi dans quel sens prendre le premier
    if (line.length === order[0]?.length && Math.min(near(w[0] as LonLat), near(w.at(-1) as LonLat)) > Math.min(distanceM(line[0] as LonLat, w[0] as LonLat), distanceM(line[0] as LonLat, w.at(-1) as LonLat))) line.reverse();
    const e2 = line.at(-1) as LonLat, seg = distanceM(e2, w[0] as LonLat) <= distanceM(e2, w.at(-1) as LonLat) ? w : [...w].reverse();
    line.push(...seg.slice(distanceM(e2, seg[0] as LonLat) < 1 ? 1 : 0));
  }
  return line;
}
/** Les villages traversés, dans l'ordre du sentier (le point du tracé le plus proche). */
export function placesAlong(els: readonly El[], line: readonly LonLat[]): { name: string; at: LonLat; i: number }[] {
  return els.filter((e): e is Place => e.type === "node" && !!e.tags?.name).map((p) => {
    const at: LonLat = [p.lon, p.lat];
    let best = 0, d = Infinity;
    line.forEach((q, i) => { const x = distanceM(at, q); if (x < d) { d = x; best = i; } });
    return { name: p.tags.name as string, at, i: best };
  }).sort((a, b) => a.i - b.i);
}
/** Où couper le sentier (nombre de points gardés) : au premier village dont le nom commence par `end` (sans accents ni majuscules) ; 0 s'il n'y est pas. */
export function cutAt(places: readonly { name: string; i: number }[], end: string): number {
  const key = slugOf(end), p = places.find((x) => slugOf(x.name).startsWith(key));
  return p ? p.i + 1 : 0;
}
/** Dénivelé positif (m) des altitudes lissées. */
export const climbOf = (ele: readonly number[]): number =>
  Math.round(ele.reduce((a, v, i) => a + (i && v > (ele[i - 1] as number) ? v - (ele[i - 1] as number) : 0), 0));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Le fichier GPX : licence d'OpenStreetMap, villages en points nommés, puis le tracé avec ses altitudes. */
export function gpxOf(name: string, pts: readonly LonLat[], ele: readonly number[], places: readonly { name: string; at: LonLat }[]): string {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Treadtrek" xmlns="http://www.topografix.com/GPX/1/1"><metadata><copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/</license></copyright>' +
    '<link href="https://www.openstreetmap.org/copyright"><text>© OpenStreetMap contributors (ODbL)</text></link></metadata>' +
    places.map((p) => `<wpt lat="${p.at[1].toFixed(6)}" lon="${p.at[0].toFixed(6)}"><name>${esc(p.name)}</name></wpt>`).join("") +
    `<trk><name>${esc(name)}</name><trkseg>` + pts.map((p, i) => `<trkpt lat="${p[1].toFixed(6)}" lon="${p[0].toFixed(6)}"><ele>${(ele[i] as number).toFixed(1)}</ele></trkpt>`).join("") + "</trkseg></trk></gpx>\n";
}
/** Nom de fichier : minuscules, sans accents ni espaces. */
export const slugOf = (name: string): string => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** La ligne ajoutée à la liste des exemples. */
export const sampleLine = (file: string, name: string, km: number, dp: number): string => `['${file}', '${name.replace(/'/g, "\\'")}', ${km.toFixed(1)}, ${String(dp)}]`;

async function overpass(q: string): Promise<El[]> {
  for (const url of OVERPASS_MIRRORS) {
    try {
      const r = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" } });
      if (r.ok) return ((await r.json()) as { elements: El[] }).elements;
      console.log(`${url} : réponse ${String(r.status)}, essai suivant…`);
    } catch (e) { console.log(`${url} : ${String(e)}, essai suivant…`); }
  }
  throw new Error("OpenStreetMap ne répond pas : réessaie plus tard.");
}
export async function main(args: readonly string[]): Promise<string> {
  const fin = args.indexOf("--fin"), end = fin >= 0 ? args[fin + 1] : undefined, rest = args.filter((_, i) => fin < 0 || (i !== fin && i !== fin + 1));
  const ids = rest.filter((a) => /^\d+$/.test(a)).map(Number), name = rest.find((a) => !/^\d+$/.test(a));
  if (!ids.length || !name) return 'Usage : npm run sentier -- <numéro de relation OpenStreetMap>… "<nom affiché>"';
  console.log("Tracé et villages depuis OpenStreetMap…");
  const els = await overpass(queryOf(ids)), line = stitch(els, ids);
  if (line.length < 2) return "Aucun chemin trouvé dans cette relation : vérifie le numéro sur openstreetmap.org.";
  const all = samplesAlong(line, STEP), stop = end ? cutAt(placesAlong(els, all), end) : all.length;
  if (!stop) return `Village « ${String(end)} » introuvable le long du sentier.`;
  const pts = all.slice(0, stop);
  console.log(`${String(pts.length)} points, altitudes…`);
  const ele = smoothedOf(await elevationsOf(fetch, pts, UA), pts.map(() => false));
  const km = pts.reduce((a, p, i) => a + (i ? distanceM(pts[i - 1] as LonLat, p) : 0), 0) / 1000, dp = climbOf(ele);
  const file = slugOf(name) + ".gpx", places = placesAlong(els, pts);
  fs.writeFileSync("gpx/" + file, gpxOf(name, pts, ele, places));
  const src = fs.readFileSync("src/samples.js", "utf8");
  if (!src.includes(`'${file}'`)) fs.writeFileSync("src/samples.js", src.replace(/\]\];\n/, `], ${sampleLine(file, name, km, dp)}];\n`));
  fs.writeFileSync("src/sample-shapes.js", execFileSync("node", ["tools/sample-shapes.mjs"], { encoding: "utf8" }));
  return `gpx/${file} : ${km.toFixed(1)} km, D+ ${String(dp)} m, ${String(places.length)} villages. Ajouté aux randonnées : pousse une branche, le numéro de version se change avant la mise en ligne.`;
}
