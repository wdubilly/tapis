import { describe, expect, it } from "../../helpers/vitest.js";
import { makePng } from "../doubles/glb-double.js";
import { DEM_ZOOM, MAX_GRADE, bridgeOver, nearRings, sleep, OVERPASS_RETRIES, STEP_M, bridgesOf, elevationsOf, gradesOf, heightIn, onBridge, samplesAlong, worldPixel } from "../../../tools/ville/relief.ts";
import { addRelief, bigBuildings, climbOf, hillOf, summaryOf } from "../../../tools/ville/relief-run.ts";
import { reliefOf } from "../../../tools/ville/terrain-grid.ts";
/** Une tuile Terrarium dont l'altitude monte de 0,1 m par pixel vers l'est, à partir de 100 m. */
const tile = () => makePng(256, 256, 6, Array.from({ length: 256 }, () => [0, ...Array.from({ length: 256 }, (_, x) => {
    const v = 100 + x * 0.1 + 32768;
    return [Math.floor(v / 256), Math.floor(v % 256), Math.round((v % 1) * 256) % 256, 255];
}).flat()]));
const LOOP = [[10, 50], [10.003, 50]];
const fake = (bridgeAnswers = [{ elements: [{ geometry: [{ lat: 50, lon: 10.001 }, { lat: 50, lon: 10.0012 }] }, {}] }]) => {
    const calls = { tiles: 0, bridges: 0 };
    const fetchFn = (url) => {
        if (String(url).includes("terrarium")) { calls.tiles++; return Promise.resolve(new Response(tile())); }
        const answer = bridgeAnswers[Math.min(calls.bridges++, bridgeAnswers.length - 1)];
        return Promise.resolve(typeof answer === "number" ? new Response("", { status: answer }) : typeof answer === "string" ? new Response(answer) : Response.json(answer));
    };
    return { fetchFn, calls };
};
const now = () => Promise.resolve();
describe("relief des parcours de ville (pente suivie par le tapis)", () => {
    it("des points tous les 10 m le long du tracé, et les altitudes lues des tuiles, chacune chargée une fois", async () => {
        const samples = samplesAlong(LOOP);
        expect(samples.length).toBe(22);   // 214 m : le départ et 21 points
        const { fetchFn, calls } = fake();
        const heights = await elevationsOf(fetchFn, samples, "ua");
        expect(calls.tiles).toBe(1);
        expect(heights.at(-1)).toBeGreaterThan(heights[0]);
        expect(worldPixel([0, 0])).toEqual([256 * 2 ** (DEM_ZOOM - 1), 256 * 2 ** (DEM_ZOOM - 1)]);
        expect(heightIn({ width: 256, height: 256, rgba: new Uint8Array(256 * 256 * 4).fill(128) }, 300, -5)).toBeCloseTo(128 * 256 + 128 + 0.5 - 32768);
        await expect(elevationsOf(() => Promise.resolve(new Response("", { status: 404 })), samples, "ua")).rejects.toThrow("tuile de relief");
    });
    it("les ponts : Overpass surchargé est réessayé, une demande refusée (400) ou des refus répétés arrêtent", async () => {
        let waited = 0;
        const wait = () => { waited++; return Promise.resolve(); };
        expect((await bridgesOf(fake([502, { elements: [{ geometry: [{ lat: 1, lon: 2 }, { lat: 1, lon: 3 }] }, { geometry: [{ lat: 1, lon: 2 }] }] }]).fetchFn, { south: 0, west: 0, north: 1, east: 1 }, "ua", wait))).toEqual([[[2, 1], [3, 1]]]);
        expect(waited).toBe(1);
        await expect(bridgesOf(fake([400]).fetchFn, { south: 0, west: 0, north: 1, east: 1 }, "ua", wait)).rejects.toThrow("400");
        expect(waited).toBe(1);
        await expect(bridgesOf(fake([504]).fetchFn, { south: 0, west: 0, north: 1, east: 1 }, "ua", wait)).rejects.toThrow("ponts indisponibles");
        expect(waited).toBe(1 + OVERPASS_RETRIES);
        expect(await bridgesOf(fake(["<?xml version=\"1.0\"?>", { elements: [] }]).fetchFn, { south: 0, west: 0, north: 1, east: 1 }, "ua", wait)).toEqual([]);   // page d'erreur d'un miroir : serveur suivant
        expect(waited).toBe(2 + OVERPASS_RETRIES);
        const samples = samplesAlong(LOOP);
        expect(onBridge(samples, [[[10.001, 50], [10.0012, 50]]]).filter(Boolean).length).toBe(2);
        expect(onBridge(samples, [[[10, 50], [10, 50]]])[0]).toBe(true);   // un pont réduit à un point compte encore
        await sleep(0);   // 14 m de pont, 4 m de marge de part et d’autre
    });
    it("la pente : relief lissé et plafonné, bosse de pont qui monte puis descend, arrondie au demi-point", () => {
        const flat = Array(20).fill(5), bridge = flat.map((_, i) => i >= 8 && i <= 10);
        const grades = gradesOf(flat, bridge);
        expect([grades[8] > 0, grades[9], grades[10] < 0]).toEqual([true, 0, true]);
        expect(gradesOf(flat, flat.map(() => false))).toEqual(flat.map(() => 0));
        const ramp = gradesOf(Array.from({ length: 30 }, (_, i) => i * STEP_M * 0.2), Array(30).fill(false));
        expect(Math.max(...ramp)).toBe(MAX_GRADE);
        expect(ramp.every((g) => g * 2 === Math.round(g * 2))).toBe(true);
    });
    it("npm run relief : le profil est écrit dans le tracé de la ville, avec son rapport ; une ville inconnue ou absente est refusée", async () => {
        const ring = (w, s, d) => [[w, s], [w + d, s], [w + d, s + d], [w, s + d], [w, s]];
        const extract = JSON.stringify({ features: [
            { properties: { kind: "building" }, geometry: { type: "Polygon", coordinates: [ring(10.001, 50.0001, 0.001)] } },   // 72 m × 111 m : grand
            { properties: { kind: "building" }, geometry: { type: "Polygon", coordinates: [ring(10.002, 50.0001, 0.0001)] } },   // petit
            { properties: { kind: "tree" }, geometry: { type: "Point", coordinates: [10, 50] } },
        ] });
        expect(bigBuildings(extract).length).toBe(1);
        const files = { "data/x.json": extract, "data/x-boucle.json": JSON.stringify({ properties: { name: "X" }, geometry: { coordinates: LOOP } }) };
        const disk = { read: (p) => files[p], write: (p, t) => { files[p] = t; } };
        const catalog = { x: { file: "data/x.json", bbox: { south: 49.99, west: 9.99, north: 50.01, east: 10.01 }, userAgent: "ua" } };
        const report = await addRelief(fake().fetchFn, disk, catalog, ["x"], now);
        const { profile: written, terrain } = JSON.parse(files["data/x-boucle.json"]).properties;
        expect(JSON.parse(files["data/villes.json"]).x.climbM).toBe(climbOf(written));   // le dénivelé de la carte suit le relief
        expect(climbOf({ stepM: 10, grades: [2, -3, 5, 0] })).toBe(1);
        expect(hillOf({ stepM: 10, grades: [5, 5, -1, 2, 2, 2, 0, 3, 3, 3, 3] })).toBe(2);   // le pont (2 pas) ne compte pas
        expect(JSON.parse(files["data/villes.json"]).x.hillM).toBe(hillOf(written));
        expect([written.stepM, written.grades.length, report.startsWith("x : 22 points"), terrain.h.length]).toEqual([STEP_M, 22, true, terrain.cols * terrain.rows]);
        await expect(addRelief(fake().fetchFn, disk, catalog, [], now)).rejects.toThrow("au moins un");
        await expect(addRelief(fake().fetchFn, disk, catalog, ["y"], now)).rejects.toThrow("« y »");
        expect(summaryOf("z", [0, 2, 3, -1])).toBe("z : 4 points, pente de -1 à 3 %, 50 % du parcours à 2 % ou plus");
        expect((await reliefOf(fake().fetchFn, LOOP, catalog.x.bbox, "ua")).profile.source).toContain("Terrarium");
    });
    it("près d'un grand bâtiment, l'altitude (son toit) est remplacée par la ligne droite entre les points sûrs", () => {
        expect(bridgeOver([10, 40, 40, 16], [false, true, true, false])).toEqual([10, 12, 14, 16]);
        expect(bridgeOver([30, 5, 7], [true, false, true])).toEqual([5, 5, 5]);   // aux bouts : le sûr le plus proche
        expect(bridgeOver([1, 2], [true, true])).toEqual([1, 2]);   // rien de sûr : inchangé
        const samples = samplesAlong(LOOP), big = [[[10.0014, 49.9999], [10.0016, 49.9999], [10.0016, 50.0001], [10.0014, 50.0001], [10.0014, 49.9999]]];
        expect(nearRings(samples, big, 30).filter(Boolean).length).toBeGreaterThan(2);
        expect(nearRings(samples, [], 30).some(Boolean)).toBe(false);
        const flat = Array(22).fill(30);
        flat[11] = 60;   // le toit d'un grand bâtiment
        expect(Math.max(...gradesOf(flat, Array(22).fill(false), STEP_M, nearRings(samples, big, 30)))).toBe(0);
    });
});
