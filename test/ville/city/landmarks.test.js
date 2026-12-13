import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { buildBuildingsGeometry } from "../../../ville/js/city/buildings.js";
import { CATALOG, loadCity } from "../../../ville/js/city/cities.js";
import { detailedPlans } from "../../../ville/js/city/facades.js";
import { MAX_LANDMARKS, buildLandmarks, heartOf, landmarkSigns } from "../../../ville/js/city/landmarks.js";
import { DEFAULT_REPERES, DEFAULT_WATER, readHeight, readReperes, readWater } from "../../../ville/js/city/region-style.js";
import { MAX_LANDMARK_NAMES, pickLandmarkLabels } from "../../../ville/js/city/street-names.js";
import { styleOf } from "../../../ville/js/city/region-palette.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -200 }]);
const square = (x, z, d = 10) => [{ x, z }, { x: x + d, z }, { x: x + d, z: z - d }, { x, z: z - d }, { x, z }];
const building = (landmark, x, z, more = {}) => ({ landmark, heightM: 10, footprint: square(x, z), ...more });
const build = (buildings, landmarks, reperes = DEFAULT_REPERES) => buildLandmarks({ route, buildings, palette: { buildings: [0xcdb48a] }, ...(landmarks ? { landmarks } : {}) }, reperes);
const top = (mesh) => { mesh.geometry.computeBoundingBox(); return mesh.geometry.boundingBox.max.y; };
describe("repères de la ville (gen-09)", () => {
    it("APP-008: chaque sorte de bâtiment repère reçoit sa forme au-dessus de son toit, les autres rien", () => {
        for (const kind of ["mosquee", "eglise", "temple", "minaret", "clocher", "tour-fort", "fort", "treillis", "obelisque"]) {
            const mesh = build([building(kind, 5, -20)]);
            expect(mesh.userData.counts).toEqual({ [kind]: 1 });
            expect(top(mesh)).toBeGreaterThan(kind === "obelisque" ? 9.9 : 10.5);
            expect(Array.from(mesh.geometry.getAttribute("position").array).every(Number.isFinite)).toBe(true);
        }
        const none = build([building(undefined, 5, -20), building("inconnu", 5, -50), building("fort", 5, -50, { footprint: square(5, -50).slice(0, 3) })]);
        expect([none.name, none.userData.counts, none.geometry.hasAttribute("position")]).toEqual(["reperes", {}, false]);
    });
    it("APP-008: la région choisit la forme des églises ; un mur teinté garde sa teinte aux créneaux", () => {
        const church = [building("eglise", 5, -20)];
        expect(top(build(church, [], { eglise: "coupole" }))).not.toBe(top(build(church)));
        const color = (b) => build([b]).geometry.getAttribute("color").getX(0);
        expect(color(building("fort", 5, -20, { wall: 0x000000 }))).toBe(0);
        expect(color(building("fort", 5, -20))).toBeGreaterThan(0);
        expect(styleOf([12.47, 41.89]).reperes).toEqual({ eglise: "coupole" });
        expect(styleOf([2.35, 48.85])).toMatchObject({ reperes: { eglise: "clocher" }, eau: 0x4f86a0 });
    });
    it("APP-008: un minaret est ajouté par la règle seulement si l'extrait n'en relève aucun près de la mosquée", () => {
        const mosque = building("mosquee", 5, -20);
        const triangles = (mesh) => mesh.geometry.getAttribute("position").count;
        const alone = triangles(build([mosque]));
        const minaret = { kind: "minaret", at: { x: 30, z: -20 }, radiusM: 1, heightM: 25 };
        expect(triangles(build([mosque], [minaret])) - triangles(build([], [minaret]))).toBeLessThan(alone);
        const far = building("minaret", 5, -190);
        expect(triangles(build([mosque, far])) - triangles(build([far]))).toBe(alone);
        // une mosquée minuscule : la règle ne divise jamais par zéro
        expect(top(build([building("mosquee", 5, -20, { footprint: square(5, -20, 0.01) })]))).toBeGreaterThan(10);
    });
    it("APP-001: un repère posé en un point n'est jamais sur le parcours ni dans un mur ; loin, les murs ne sont pas détaillés", () => {
        for (const kind of ["fontaine", "temple", "treillis", "obelisque", "minaret", "clocher", "tour-fort"])
            expect(build([], [{ kind, at: { x: 12, z: -20 }, radiusM: 2, heightM: 12 }]).userData.counts).toEqual({ [kind]: 1 });
        expect(build([], [{ kind: "fontaine", at: { x: 2, z: -20 }, radiusM: 2, heightM: 1 }]).userData.counts).toEqual({});
        expect(build([building(undefined, 5, -20)], [{ kind: "fontaine", at: { x: 10, z: -25 }, radiusM: 2, heightM: 1 }]).userData.counts).toEqual({});
        expect(build([], [{ kind: "mosquee", at: { x: 12, z: -20 }, radiusM: 2, heightM: 1 }]).userData.counts).toEqual({});
        expect(build([building("fort", 200, -20)]).userData.counts).toEqual({});
        const many = Array.from({ length: MAX_LANDMARKS + 5 }, (_, i) => ({ kind: "fontaine", at: { x: 20 + i * 5, z: -20 }, radiusM: 1, heightM: 1 }));
        expect(build([], many).userData.counts).toEqual({ fontaine: MAX_LANDMARKS });
    });
    it("le cœur d'un bâtiment en L est dans ses murs", () => {
        const l = [[0, 0], [20, 0], [20, 2], [2, 2], [2, 20], [0, 20], [0, 0]].map(([x, z]) => ({ x, z }));
        const { at, room } = heartOf(l);
        expect(room).toBeGreaterThan(0);
        expect(at.x < 2 || at.z < 2).toBe(true);
        expect(heartOf(square(0, 0)).at).toEqual({ x: 5, z: -5 });
    });
    it("APP-008: une tour en treillis n'est jamais extrudée, un fort garde sa cour, un repère n'a ni vitrine ni auvent", () => {
        const geometry = (b) => buildBuildingsGeometry([b], [0xffffff], route);
        expect(geometry(building("treillis", 5, -20)).hasAttribute("position")).toBe(false);
        const roof = (b) => { const g = geometry(b), p = g.getAttribute("position"); let sum = 0;
            for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].every((k) => p.getY(i + k) > 9.9)) sum += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getZ(i + 2) - p.getZ(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getZ(i + 1) - p.getZ(i))) / 2;
            return Math.round(sum); };
        const holes = [square(8, -23, 4)];
        expect(roof(building("fort", 5, -20, { holes }))).toBe(84);
        expect(roof(building("fort", 5, -20, { holes, footprint: square(5, -20).reverse() }))).toBe(84);
        const shop = { ...building("temple", 5, -20), usage: "shop" };
        expect(detailedPlans([shop], { route, detail: "full", region: "inde" }).size).toBe(0);
        expect(detailedPlans([{ ...shop, landmark: undefined }], { route, detail: "full", region: "inde" }).size).toBe(1);
    });
    it("APP-008: chaque ville du catalogue a ses repères, les mêmes à chaque chargement, et une scène légère", async () => {
        for (const { itinerary } of CATALOG) {
            const city = await loadCity(itinerary);
            const [a, b] = [1, 2].map(() => buildLandmarks(city, styleOf(city.origin).reperes));
            expect(Object.keys(a.userData.counts).length).toBeGreaterThan(0);
            expect(Array.from(a.geometry.getAttribute("position").array)).toEqual(Array.from(b.geometry.getAttribute("position").array));
            expect(a.geometry.getAttribute("position").count / 3).toBeLessThan(60_000);
        }
    });
});
describe("noms et réglages des repères", () => {
    it("APP-003: les repères nommés près du parcours ont une plaque à côté du chemin, une par nom, en nombre plafonné", () => {
        const signs = landmarkSigns({ buildings: [building("temple", 5, -20, { name: "Mandir" }), building("temple", 5, -60), { ...building(undefined, 5, -90), name: "Maison" }],
            landmarks: [{ kind: "fontaine", at: { x: -20, z: -200 }, name: "Trevi" }, { kind: "fontaine", at: { x: 0, z: 0 } }] });
        expect(signs.map((s) => s.name)).toEqual(["Mandir", "Trevi"]);
        expect(landmarkSigns({ buildings: [] })).toEqual([]);
        const labels = pickLandmarkLabels([...signs, signs[0], { name: "Loin", at: { x: 500, z: 0 } }], route);
        expect(labels.map((l) => l.text)).toEqual(["Trevi", "Mandir"]);
        expect(labels.map((l) => Math.round(l.at.x * 10) / 10)).toEqual([-4.5, 4.5]); // du côté du repère, jamais sur le chemin
        expect(labels[0].direction.x).toBeCloseTo(1);
        const many = Array.from({ length: 9 }, (_, i) => ({ name: `R${String(i)}`, at: { x: 5 + i, z: 0 } }));
        expect(pickLandmarkLabels(many, route)).toHaveLength(MAX_LANDMARK_NAMES);
        const still = createPath([{ x: 0, z: 0 }, { x: 5, z: 0 }, { x: 0, z: 0 }]);
        expect(pickLandmarkLabels([{ name: "a", at: { x: 5, z: 1 } }], still)[0].at.x).toBeCloseTo(5);
    });
    it("APP-012: un réglage de région illisible est refusé, le repli du moteur reste", () => {
        expect([{ eglise: "coupole" }, { eglise: "pagode" }, null, 3].map(readReperes)).toEqual([{ eglise: "coupole" }, undefined, undefined, undefined]);
        expect([DEFAULT_WATER, -1, 0x1000000, "bleu"].map(readWater)).toEqual([DEFAULT_WATER, undefined, undefined, undefined]);
        expect([15, 2, 61, "haut"].map(readHeight)).toEqual([15, undefined, undefined, undefined]);
        expect(styleOf([2.35, 48.85]).hauteur).toBeGreaterThan(styleOf([51.53, 25.28]).hauteur);
    });
});
