import { NIGHT } from "../../../ville/js/city/toon.js";
import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { CATALOG, loadCity } from "../../../ville/js/city/cities.js";
import { loadSouq } from "../../../ville/js/city/souq-data.js";
import { KERB_DISTANCE_M, buildWater, levelOf, shoreline, waterMaterial } from "../../../ville/js/city/water.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -200 }]);
const square = (x, z, d) => [{ x, z }, { x: x + d, z }, { x: x + d, z: z - d }, { x, z: z - d }, { x, z }];
const sea = { kind: "mer", rings: [[{ x: 10, z: 0 }, { x: 900, z: 0 }, { x: 900, z: -900 }, { x: 12, z: -900 }, { x: 10, z: 0 }], square(100, -100, 20)] };
const heights = (mesh) => { const p = mesh.geometry.getAttribute("position"); return [...new Set(Array.from({ length: p.count }, (_, i) => Math.round(p.getY(i) * 1000) / 1000))]; };
describe("eau et rivage (gen-10)", () => {
    it("APP-003: sans donnée d'eau, rien n'est ajouté", () => {
        expect(buildWater({ route, areas: [] }, 0x4f86a0).children).toHaveLength(0);
        expect(buildWater({ route, areas: [], water: [], piers: [] }, 0x4f86a0).name).toBe("eau");
    });
    it("APP-003: la nappe est sous les voies ; un bassin est surélevé, sauf s'il touche le parcours ou s'il est grand", () => {
        expect(levelOf({ rings: [square(10, -20, 5)] }, route)).toBe(0.35);
        expect(levelOf({ rings: [square(-2, -20, 5)] }, route)).toBe(0.035);
        expect(levelOf({ rings: [square(10, -20, 50)] }, route)).toBe(0.035);
        const group = buildWater({ route, areas: [], water: [sea, { kind: "bassin", rings: [square(-30, -20, 5)] }] }, 0x0000ff, () => 1002.5);
        const sheet = group.getObjectByName("nappe");
        expect(heights(sheet).sort()).toEqual([0.035, 0.35]);
        expect(sheet.geometry.getAttribute("color").getZ(0)).toBe(1);
    });
    it("l'île reste un trou dans la mer", () => {
        const p = buildWater({ route, areas: [], water: [sea] }, 0).getObjectByName("nappe").geometry.getAttribute("position");
        let area = 0;
        for (let i = 0; i < p.count; i += 3) area += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getZ(i + 2) - p.getZ(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getZ(i + 1) - p.getZ(i))) / 2;
        expect(Math.round(area)).toBe(890 * 900 - 900 - 400);
    });
    it("APP-001: la margelle borde l'eau proche, pas le bord coupé de l'extrait, une plage, ni le parcours", () => {
        // la côte proche (biais de 10 à 12 m) et les deux côtés proches de l'île ; les bords de l'emprise sont exclus
        const edges = shoreline([sea], [], route);
        expect(edges.every(([a, b]) => Math.min(a.x, b.x) <= KERB_DISTANCE_M)).toBe(true);
        expect(edges.some(([a, b]) => a.z === 0 && b.z === 0)).toBe(false);
        expect(edges.length).toBe(4);
        // une baie étroite, toute proche : seul son rivage en biais est bordé, pas ses trois côtés coupés
        const bay = { kind: "mer", rings: [[{ x: 10, z: 0 }, { x: 60, z: 0 }, { x: 60, z: -90 }, { x: 14, z: -90 }, { x: 10, z: 0 }]] };
        expect(shoreline([bay], [], route)).toEqual([[{ x: 14, z: -90 }, { x: 10, z: 0 }]]);
        const basin = { kind: "bassin", rings: [square(20, -20, 5)] };
        expect(shoreline([basin], [], route)).toHaveLength(4);
        expect(shoreline([basin], [{ kind: "park", ring: square(20, -20, 5) }, { kind: "beach", ring: square(18, -18, 9) }], route)).toHaveLength(0);
        expect(shoreline([{ kind: "bassin", rings: [square(-1, -20, 2)] }], [], route)).toHaveLength(0);
    });
    it("APP-003: jetées en surface ou en ligne, un segment nul n'ajoute rien", () => {
        const pier = (closed, points) => buildWater({ route, areas: [], piers: [{ closed, points }] }, 0).getObjectByName("rivage").geometry.getAttribute("position").count / 3;
        expect(pier(true, square(20, -20, 10))).toBe(2);
        expect(pier(false, [{ x: 20, z: 0 }, { x: 40, z: 0 }, { x: 40, z: 0 }])).toBe(2);
    });
    it("le clapot avance avec l'horloge et ne dépend que de la place dans la ville", () => {
        const time = { value: 0 };
        const shader = { uniforms: {}, vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>" };
        waterMaterial(time).onBeforeCompile(shader);
        expect(shader.uniforms.waterTime).toBe(time);
        expect(shader.uniforms.waterNight).toBe(NIGHT);   // reflet du ciel, de jour comme de nuit
        expect(shader.vertexShader).toContain("vGlance");
        expect(shader.vertexShader).toContain("vWater = transformed.xz");
        expect(shader.fragmentShader).toContain("waterTime");
        for (const now of [() => 1002.5, undefined]) {
            const surface = buildWater({ route, areas: [], water: [sea] }, 0, now).getObjectByName("nappe");
            expect(() => surface.onBeforeRender()).not.toThrow();
        }
    });
    it("APP-003: les villes au bord de la mer (ou d'un estuaire, le Tage à Lisbonne) l'ont, le souk ses bassins ; l'extrait est converti en mètres", async () => {
        const towns = CATALOG.filter((c) => !c.variantOf);   // une autre boucle (courte…) partage l'eau de sa ville
        const cities = await Promise.all(towns.map((c) => loadCity(c.itinerary)));
        expect(towns.filter((_, k) => cities[k].water.some((w) => w.kind === "mer")).map((c) => c.itinerary).sort()).toEqual(
            ["doha-corniche", "dubrovnik-remparts", "lisbonne-alfama", "marseille-vieux-port", "miami-ocean-drive", "port-louis", "porto-san-giorgio"]);
        // une randonnée dans les terres (Vidauban) n'a ni rivière ni bassin dans son emprise
        expect(towns.filter((_, k) => cities[k].water.length === 0).map((c) => c.itinerary)).toEqual(["vidauban-chateauneuf"]);
        const loop = { geometry: { coordinates: [[51.53, 25.285], [51.531, 25.285]] } };
        const ring = [[51.53, 25.285], [51.531, 25.285], [51.531, 25.286], [51.53, 25.285]];
        const f = (properties, type, coordinates) => ({ properties, geometry: { type, coordinates } });
        const city = loadSouq({ features: [f({ kind: "pier" }, "Polygon", [ring]), f({ kind: "pier" }, "LineString", ring.slice(0, 2)), f({ kind: "landmark", landmark: "fontaine", heightM: 1, radiusM: 2 }, "Point", ring[0]),
            f({ kind: "landmark", landmark: "fontaine", heightM: 1, radiusM: 2, name: "Trevi" }, "Point", ring[0]), f({ kind: "building", heightM: 5, landmark: "fort", name: "Koot" }, "Polygon", [ring, ring])] }, loop, {});
        expect(city.piers.map((p) => [p.closed, p.points.length])).toEqual([[true, 4], [false, 2]]);
        expect(city.landmarks).toEqual([{ kind: "fontaine", heightM: 1, radiusM: 2, at: { x: 0, z: -0 } }, { kind: "fontaine", heightM: 1, radiusM: 2, at: { x: 0, z: -0 }, name: "Trevi" }]);
        expect([city.buildings[0].landmark, city.buildings[0].name, city.buildings[0].holes.length]).toEqual(["fort", "Koot", 1]);
    });
});
