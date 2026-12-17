import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { buildRoadsGeometry, widthOf } from "../../../ville/js/city/roads.js";
import { KERB_BEVEL_DROP_M, KERB_LIFT_M, MAX_CROSSINGS, MAX_SIDEWALK_ROADS, buildWalkways, pushBevel, pushWall } from "../../../ville/js/city/walkways.js";
/** Sommets d'un tronçon de trottoir en relief : dessus, puis de chaque côté arête, chanfrein et flanc. */
const SLAB = 6 + 2 * (6 + 6 + 6);
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]);
const BASE = buildWalkways([], route).positions.length / 3;
const line = (extra, length = 10, x = 20) => ({ highway: "footway", points: [{ x, z: 0 }, { x, z: -length }], ...extra });
const added = (roads) => buildWalkways(roads, route).positions.length / 3 - BASE;
describe("sol et route", () => {
    it("APP-003: le chemin suivi a son trottoir, un ruban gris de 1,8 m (plus de ruban jaune, qui cachait la rue)", () => {
        const { positions, colors } = buildWalkways([], route);
        expect(BASE).toBe(6);
        expect(Math.max(...positions.filter((_, i) => i % 3 === 0).map(Math.abs))).toBeCloseTo(0.9);
        // Gris clair : les trois composantes proches, aucune dominante jaune.
        expect(Math.max(...colors) - Math.min(...colors)).toBeLessThan(0.15);
        expect(Math.min(...colors)).toBeGreaterThan(0.4);
    });
    it("APP-003: un trottoir tracé à part est un ruban de 1,8 m, un passage piéton une suite de bandes en travers", () => {
        expect(added([line({ footway: "sidewalk" })])).toBe(SLAB);
        // 5 m de passage : une bande tous les mètres.
        expect(added([line({ footway: "crossing" }, 5)])).toBe(30);
        expect(added([line({ footway: "crossing" }, 0)])).toBe(0);
        expect(added([line({})])).toBe(0);
    });
    it("APP-003: les trottoirs portés par la voie se posent du côté demandé, de part et d'autre de la chaussée", () => {
        const side = (sidewalk) => {
            const { positions } = buildWalkways([{ highway: "residential", sidewalk, points: [{ x: 20, z: 0 }, { x: 20, z: -10 }] }], route);
            return positions.filter((_, i) => i % 3 === 0).slice(0, -BASE).map((x) => x - 20);
        };
        const half = widthOf("residential") / 2;
        expect(side("both")).toHaveLength(2 * SLAB);
        // Marcher vers -z : la gauche est à l'ouest (x négatif).
        expect(Math.max(...side("left"))).toBeCloseTo(-half);
        expect(Math.min(...side("right"))).toBeCloseTo(half);
        expect(added([line({ highway: "residential", sidewalk: "left" })])).toBe(SLAB);
    });
    it("APP-003: les trottoirs et passages sont plafonnés, les plus proches du parcours d'abord", () => {
        const many = (extra, count) => Array.from({ length: count }, (_, i) => line(extra, 5, 10 + i));
        expect(added(many({ footway: "sidewalk" }, MAX_SIDEWALK_ROADS + 20))).toBe(MAX_SIDEWALK_ROADS * SLAB);
        expect(added(many({ footway: "crossing" }, MAX_CROSSINGS + 20))).toBe(MAX_CROSSINGS * 30);
    });
    it("APP-003: les rubans se fondent dans le maillage des voies, sans maillage en plus", () => {
        const base = buildRoadsGeometry([line({ highway: "primary" })]).getAttribute("position").count;
        const withMarks = buildRoadsGeometry([line({ highway: "primary" })], 0x808080, buildWalkways([], route)).getAttribute("position").count;
        expect(withMarks - base).toBe(BASE);
    });
    it("APP-003: un trottoir est en relief : dessus à hauteur de bordure, flancs verticaux plus sombres", () => {
        const { positions, colors } = buildWalkways([line({ footway: "sidewalk" })], route);
        const ys = positions.filter((_, i) => i % 3 === 1);
        expect(Math.max(...ys)).toBeGreaterThan(KERB_LIFT_M);
        // Le flanc descend presque au sol ; sa teinte est la plus sombre du trottoir.
        expect(Math.min(...ys.slice(BASE))).toBeLessThan(0.05);
        expect(Math.min(...colors.slice(BASE * 3))).toBeLessThan(0.4);
        const out = { positions: [], colors: [] };
        pushWall(out, { x: 0, z: 0 }, { x: 0, z: 0 }, 1, 0, 1, { r: 0, g: 0, b: 0 });
        expect(out.positions).toHaveLength(0);
    });
    it("APP-003: sous le chemin suivi, le trottoir est en relief le long d'une chaussée et à plat quand il la traverse", () => {
        const along = createPath([{ x: 0, z: 0, kerb: true }, { x: 0, z: -10, kerb: true }, { x: 0, z: -20 }]);
        const { positions } = buildWalkways([], along);
        // Un tronçon en relief, un à plat (6 sommets).
        expect(positions.length / 3).toBe(SLAB + 6);
    });
    it("APP-003: le coin de la bordure est arrondi d'un chanfrein qui descend vers la chaussée, puis le flanc reprend", () => {
        const out = { positions: [], colors: [] };
        pushBevel(out, { x: 0, z: 0 }, { x: 0, z: -10 }, 0.5, 0.4, KERB_LIFT_M, KERB_LIFT_M - KERB_BEVEL_DROP_M, { r: 1, g: 0.8, b: 0.2 });
        const ys = out.positions.filter((_, i) => i % 3 === 1);
        expect([Math.max(...ys), Math.min(...ys)]).toEqual([KERB_LIFT_M, KERB_LIFT_M - KERB_BEVEL_DROP_M]);
        const empty = { positions: [], colors: [] };
        pushBevel(empty, { x: 0, z: 0 }, { x: 0, z: 0 }, 0.5, 0.4, 1, 0, { r: 0, g: 0, b: 0 });
        expect(empty.positions).toHaveLength(0);
    });
});
