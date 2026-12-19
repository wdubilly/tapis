import { readFileSync } from "node:fs";
import { encode } from "jpeg-js";
import { afterEach, describe, expect, it, vi } from "../../helpers/vitest.js";
import { MAX_EXTRACT_BYTES, REAL_DISK, checksOf, createCity, main, realDeps, reportOf } from "../../../tools/ville/create-city.ts";
import { CITIES } from "../../../tools/ville/cities.ts";
import { OVERPASS_URL } from "../../../tools/ville/extract-souq.ts";
import { TEXTURE_PX } from "../../../tools/ville/materials-textures.ts";
import { PANORAMAX_SEARCH } from "../../../tools/ville/panoramax.ts";
import { OSM_ATTRIBUTION } from "../../../ville/js/city/licence.js";
import { parseLibrary } from "../../../ville/js/city/material-library.js";
import { makeZip } from "../doubles/zip-double.js";
import { makePng } from "../doubles/glb-double.js";
/** Une tuile de relief plate (Terrarium, 100 m). */
const TILE = makePng(256, 256, 6, Array.from({ length: 256 }, () => [0, ...Array(256).fill([128, 100, 0, 255]).flat()]));
const city = {
    itinerary: "essai",
    label: "Essai",
    place: "Un lieu d'essai",
    name: "Essai",
    bbox: { south: 49.99, west: 9.99, north: 50.01, east: 10.01 },
    userAgent: "drwil_walk test",
    file: "data/essai.json",
    route: { points: [[50, 10], [50, 10.002]], return: "aller-retour" },
};
const jpeg = (rgb, size) => {
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++)
        data.set([...rgb, 255], i * 4);
    return encode({ width: size, height: size, data }, 90).data;
};
const way = (id, tags, ...points) => ({ type: "way", id, tags, geometry: points.map(([lon, lat]) => ({ lat, lon })) });
const OVERPASS = {
    osm3s: { timestamp_osm_base: "2026-11-04T00:00:00Z" },
    elements: [
        way(1, { highway: "residential" }, [10, 50], [10.001, 50], [10.002, 50]),
        way(2, { highway: "footway" }, [10.002, 50], [10.002, 50.001]),
        way(3, { building: "yes" }, [10, 50.0003], [10.001, 50.0003], [10.001, 50.0006], [10, 50.0003]),
    ],
};
/** Le réseau simulé : Overpass, Panoramax, les vignettes des photos et les archives CC0 d'ambientCG. */
function network(photos = [], relief = true) {
    return vi.fn((input) => {
        const url = input;
        if (String(url).includes("terrarium"))
            return Promise.resolve(relief ? new Response(TILE) : new Response("", { status: 503 }));
        const asset = /file=(\w+)_1K-JPG\.zip/.exec(url)?.[1];
        if (url === OVERPASS_URL)
            return Promise.resolve(Response.json(OVERPASS));
        if (asset)
            return Promise.resolve(new Response(Buffer.from(makeZip({ [`${asset}_1K-JPG_Color.jpg`]: jpeg([128, 128, 128], TEXTURE_PX), [`${asset}_1K-JPG_NormalGL.jpg`]: jpeg([128, 128, 255], TEXTURE_PX) }))));
        if (url.startsWith(PANORAMAX_SEARCH)) {
            const features = photos.map((p) => ({
                id: p.id,
                geometry: { coordinates: [10.001, 50 + p.dLat] },
                properties: { "geovisio:producer": "Alice", license: "CC-BY-SA-4.0", "geovisio:thumbnail": `https://x/${p.id}.jpg` },
            }));
            return Promise.resolve(Response.json({ features }));
        }
        return Promise.resolve(new Response(Buffer.from(jpeg([200, 150, 90], 64))));
    });
}
function memory(initial = {}, provided = {}) {
    const files = { ...initial };
    return {
        files,
        read: (path) => files[path] ?? "",
        write: (path, text) => { files[path] = text; },
        readBytes: (path) => provided[path],
        list: () => Object.keys(provided).map((p) => p.split("/").pop()),
    };
}
const deps = (disk, fetchFn) => ({ fetchFn, disk, token: undefined, pause: () => Promise.resolve() });
const CATALOG = readFileSync(new URL("../../../ville/data/villes.json", import.meta.url), "utf8");
afterEach(() => vi.useRealTimers());
describe("commande unique de création d'une ville (hors casque)", () => {
    it("APP-003, APP-012: écrit extrait, boucle, photos et bibliothèque, et dit d'où vient chaque couleur", async () => {
        const disk = memory({}, { "/photos/rue.jpg": jpeg([180, 90, 60], 64), "/photos/notes.txt": new Uint8Array() });
        const report = await createCity(deps(disk, network([{ id: "p1", dLat: 0.0001 }])), city, "/photos");
        expect(report).toContain("relief : essai");   // le relief est calculé avec la ville
        expect(JSON.parse(Object.entries(disk.files).find(([p]) => p.endsWith("-boucle.json"))[1]).properties.profile.stepM).toBe(10);
        const extract = JSON.parse(disk.files["data/essai.json"]);
        expect(extract.attribution).toContain(OSM_ATTRIBUTION);
        const vertices = new Set(extract.features.filter((f) => f.properties.kind === "highway").flatMap((f) => f.geometry.coordinates.map((p) => p.join(","))));
        const loop = JSON.parse(disk.files["data/essai-boucle.json"]);
        expect(loop.geometry.coordinates.filter((p) => !vertices.has(p.join(",")))).toEqual([]);
        expect(JSON.parse(disk.files["assets/materials/essai-photos.json"])).toHaveLength(1);
        const library = parseLibrary(JSON.parse(disk.files["assets/materials/essai.json"]));
        expect(library.materials.map((m) => m.asset)).toEqual(["Plaster001", "Bricks106A", "Planks037A"]);
        expect(library.provisional).toBe(false);
        expect(report).toContain("retenues à moins de 30 m du tracé");
        expect(report).toContain("2 photo(s) dont 1 fournie(s) par le demandeur");
        expect(report).toMatch(/- #[0-9a-f]{6} \(\d+ %\) — panoramax p1, à \d+ m du tracé, Alice, CC-BY-SA-4.0/);
        expect(report).toMatch(/— photo fournie par le demandeur \(rue\.jpg\)/);
        expect(report).not.toContain("/photos");
    });
    it("APP-008, APP-012: sans photo à 1 km, se replie sur la palette de la région et le dit", async () => {
        const disk = memory();
        const report = await createCity(deps(disk, network([], false)), city);
        expect(report).toContain("aucune photo retrouvée, même à 1 km du tracé");
        expect(report).toContain("relief indisponible");   // le service de relief absent n'empêche pas la ville
        expect(report).toContain("Couleurs (provisoire : aucune photo, même à 1 km du tracé : palette de la région « ailleurs » (APP-008))");
        expect(report).toContain("faute de photo à moins de 1 km");
        expect(parseLibrary(JSON.parse(disk.files["assets/materials/essai.json"])).provisional).toBe(true);
    });
    it("APP-012: une vignette en échec est écartée et dite, les autres couleurs restent ; toutes en échec, palette de la région", async () => {
        const base = network([{ id: "bonne", dLat: 0.0001 }, { id: "lente", dLat: 0.0002 }]);
        const slow = (url, init) => String(url).endsWith("lente.jpg") ? Promise.reject(Object.assign(new TypeError("fetch failed"), { cause: { code: "UND_ERR_CONNECT_TIMEOUT" } })) : base(url, init);
        const report = await createCity(deps(memory(), slow), city);
        expect(report).toContain("1 vignette(s) non lue(s)");
        expect(report).toContain("vignette panoramax lente écartée : fetch failed (UND_ERR_CONNECT_TIMEOUT)");
        expect(report).toContain("(photos : 1 photo(s) dont 0 fournie(s) par le demandeur)");
        const down = (url, init) => (String(url).endsWith(".jpg") && String(url).startsWith("https://x/") ? Promise.reject(new Error("coupé")) : base(url, init));
        expect(await createCity(deps(memory(), down), city)).toContain("Couleurs (provisoire");
    });
    it("APP-012: un service en échec laisse le disque intact et le message dit la cause", async () => {
        const disk = memory({ "data/villes.json": CATALOG });
        const base = network([{ id: "p", dLat: 0.0001 }]);
        const noTextures = (url, init) => String(url).includes("ambientcg") ? Promise.reject(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } })) : base(url, init);
        const args = ["essai", "--nom", "Essai", "--emprise", "49.99,9.99,50.01,10.01", "--depart", "50,10", "--arrivee", "50,10.002"];
        await expect(main(args, deps(disk, noTextures))).rejects.toThrow("rien n'a été écrit : fetch failed (ECONNRESET)");
        expect(disk.files).toEqual({ "data/villes.json": CATALOG });
    });
    it("dit le poids écrit de chaque fichier et la durée de la commande", async () => {
        const disk = memory({ "data/villes.json": CATALOG });
        const report = await main(["souq"], deps(disk, network()));
        expect(report).toMatch(/- data\/souq-waqif-boucle\.json \(\d+ Ko\)/);
        expect(report).toMatch(/Durée : \d+ s$/);
    });
    it("utilise les seules photos fournies quand le réseau n'en rend aucune", async () => {
        const disk = memory({}, { "/p/a.JPEG": jpeg([140, 110, 80], 64) });
        const report = await createCity(deps(disk, network()), city, "/p");
        expect(report).toContain("(photos : 1 photo(s) dont 1 fournie(s) par le demandeur)");
    });
    it("gen-15: des photos de feuillage seul, ou prises loin de tout bâtiment, laissent la palette de la région", async () => {
        const green = await createCity(deps(memory({}, { "/p/a.JPEG": jpeg([90, 120, 60], 64) }), network()), city, "/p");
        expect(green).toContain("(provisoire : aucune façade sur les photos : palette");
        const far = await createCity(deps(memory(), network([{ id: "loin", dLat: 0.004 }])), city);
        expect(far).toContain("1 photo(s) écartée(s) : à plus de 40 m de tout bâtiment");
        expect(far).toContain("provisoire");
    });
    it("dit l'origine non connue d'une couleur sans provenance", () => {
        const lines = reportOf(city, { photos: [], radiusM: 100, notes: [] }, { source: "photos", note: "n", list: [{ hex: "#aabbcc", share: 0.5 }] }, ["f"]);
        expect(lines).toContain("- #aabbcc (50 %) — origine non dite");
        expect(lines).toContain("retenues à moins de 100 m du tracé");
    });
    it("APP-003: rejoue une ville du catalogue sans toucher aux autres, longueur de boucle à jour, et décrit une nouvelle ville dans le catalogue", async () => {
        const disk = memory({ "data/villes.json": CATALOG });
        await main(["souq"], deps(disk, network()));
        const [before, after] = [JSON.parse(CATALOG), JSON.parse(disk.files["data/villes.json"])];
        expect(Number.isFinite(after.souq.lengthKm)).toBe(true); expect(after.souq.climbM).toBeGreaterThanOrEqual(0);   // dénivelé avec le relief
        expect({ ...after, souq: { ...after.souq, lengthKm: before.souq.lengthKm, climbM: before.souq.climbM, hillM: before.souq.hillM } }).toEqual(before);
        expect(Object.keys(disk.files)).toContain("data/souq-waqif-boucle.json");
        const fresh = memory({ "data/villes.json": CATALOG });
        await main(["essai", "--nom", "Essai", "--emprise", "49.99,9.99,50.01,10.01", "--depart", "50,10", "--arrivee", "50,10.002"], deps(fresh, network()));
        expect(JSON.parse(fresh.files["data/villes.json"])).toMatchObject({ essai: { itinerary: "essai", file: "data/essai.json", label: "Essai", labelEn: "Essai" }, souq: { itinerary: "doha-souq-waqif" } });
        await expect(main(["inconnue"], deps(fresh, network()))).rejects.toThrow("n'est pas décrite");
    });
    it("SEC-007: lit le jeton Mapillary dans l'environnement seulement, et attend entre deux recherches", async () => {
        vi.useFakeTimers();
        const real = realDeps({ MAPILLARY_TOKEN: "jeton-fictif" });
        expect(real).toMatchObject({ fetchFn: fetch, disk: REAL_DISK, token: "jeton-fictif" });
        expect(realDeps({}).token).toBeUndefined();
        const waited = vi.fn();
        void real.pause().then(waited);
        await vi.advanceTimersByTimeAsync(2000);
        expect(waited).toHaveBeenCalled();
    });
    it("lit le disque réel : des octets et la liste d'un dossier", () => {
        expect(REAL_DISK.readBytes("package.json").length).toBeGreaterThan(10);
        expect(REAL_DISK.list("tools/ville")).toContain("create-city.ts");
    });
    it("contrôle de la ville : longueur, bâtiments, gradins et poids, avec une alerte pour ce qui semble raté", () => {
        const extract = (n, part = 0) => JSON.stringify({ features: Array.from({ length: n }, (_, i) => ({ properties: { kind: "building", ...(i < part ? { minHeightM: 30 } : {}) } })).concat([{ properties: { kind: "tree" } }]) });
        const good = checksOf(4.2, extract(60, 3));
        expect(good).toEqual(["parcours de 4.2 km", "60 bâtiments dont 3 parties en hauteur", "extrait de 2 Ko"]);
        const bad = checksOf(0.4, extract(10) + " ".repeat(MAX_EXTRACT_BYTES));
        expect(bad.every((line) => line.includes("ALERTE"))).toBe(true);
        const report = reportOf(CITIES.souq, { photos: [], radiusM: 100, notes: [] }, { source: "photos", note: "n", list: [] }, ["f"], [], good);
        expect(report.split("\n").slice(2, 4)).toEqual(["Contrôle :", "- parcours de 4.2 km"]);
    });
});
