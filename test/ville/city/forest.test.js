import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { FOREST_ROWS_M, PATH_CLEAR_M, ROAD_CLEAR_M, buildForest, forestSpots, oakModel, pineModel, thinned } from "../../../ville/js/city/forest.js";

const square = (x0, z0, x1, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }, { x: x0, z: z0 }];
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 300, z: 0 }], false);
const wood = { kind: "wood", ring: square(100, -60, 200, 60) };
const near = (p) => Math.abs(p.at.z);
describe("forêt le long du parcours (gen-15)", () => {
    it("des arbres de part et d'autre, seulement là où le parcours passe dans un bois, jamais sur le chemin ; toujours les mêmes", () => {
        const spots = forestSpots([wood, { kind: "grass", ring: square(0, -60, 100, 60) }, { kind: "wood", ring: square(0, 0, 1, 1).slice(0, 3) }], route);
        expect(spots.length).toBeGreaterThan(60);
        expect(spots.every((s) => s.at.x >= 100 && s.at.x <= 200 && near(s) >= PATH_CLEAR_M && near(s) <= FOREST_ROWS_M.at(-1) + 3)).toBe(true);
        expect(spots.some((s) => s.at.z > 0) && spots.some((s) => s.at.z < 0)).toBe(true);
        expect(spots.some((s) => s.pine) && spots.some((s) => !s.pine)).toBe(true);
        expect(forestSpots([wood], route)).toEqual(spots);
    });
    it("aucun arbre sur une autre voie du bois (sa demi-largeur et une marge), ni sur le parcours qui repasse", () => {
        const track = { highway: "track", points: [{ x: 150, z: -60 }, { x: 150, z: 5 }, { x: 150, z: 5 }, { x: 150, z: 60 }] };   // un sommet répété
        const spots = forestSpots([wood], route, 900, [track]);
        expect(spots.length).toBeGreaterThan(40);
        expect(spots.every((s) => Math.abs(s.at.x - 150) >= 1 + ROAD_CLEAR_M)).toBe(true);
        const back = createPath([{ x: 0, z: 0 }, { x: 300, z: 0 }, { x: 300, z: 10 }, { x: 0, z: 10 }], false);
        expect(forestSpots([wood], back).every((s) => Math.abs(s.at.z - 10) >= PATH_CLEAR_M && Math.abs(s.at.z) >= PATH_CLEAR_M)).toBe(true);
    });
    it("rien sans bois ni plafond ; au-delà du plafond, un sur deux… sur toute la traversée", () => {
        expect(forestSpots([], route)).toEqual([]);
        expect(forestSpots([wood], route, 0)).toEqual([]);
        const all = forestSpots([wood], route), few = forestSpots([wood], route, 10);
        expect(few).toHaveLength(10);
        expect(Math.max(...few.map((s) => s.at.x)) - Math.min(...few.map((s) => s.at.x))).toBeGreaterThan(60);
        expect(thinned(all, 1e6)).toEqual(all);
        expect(thinned([], 5)).toEqual([]);
    });
    it("deux maillages instanciés, chênes et pins, très légers ; vides sans arbre", () => {
        const spots = forestSpots([wood], route), forest = buildForest(spots);
        expect(forest.children.map((m) => m.name)).toEqual(["chenes", "pins"]);
        expect(forest.children.reduce((n, m) => n + m.count, 0)).toBe(spots.length);
        expect(forest.userData.spots).toHaveLength(spots.length);
        for (const model of [oakModel(), pineModel()]) expect(model.getAttribute("position").count / 3).toBeLessThan(60);
        expect(buildForest([]).children.map((m) => m.count)).toEqual([0, 0]);
    });
});
