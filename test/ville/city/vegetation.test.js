import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_AREAS, buildVegetation } from "../../../ville/js/city/vegetation.js";
import { MAX_LINE_PIECES, partsAlong } from "../../../ville/js/city/along-lines.js";
import { FENCE_STEP_M, HEDGE_DEPTH, HEDGE_STEP_M } from "../../../ville/js/city/planters.js";
import { HEDGE_HEIGHT_M, mergeParts } from "../../../ville/js/city/furniture.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]);
const square = (x, kind = "park") => ({
    kind,
    ring: [{ x, z: 0 }, { x: x + 10, z: 0 }, { x: x + 10, z: -10 }, { x, z: -10 }, { x, z: 0 }],
});
const line = (x, length = 10) => ({ points: [{ x, z: 0 }, { x, z: -length }] });
const count = (areas) => buildVegetation(areas, route).getAttribute("position").count;
const box = (parts) => { const g = mergeParts(parts); g.computeBoundingBox(); return g.boundingBox; };
describe("verdure au sol, haies et clôtures", () => {
    it("APP-003: une surface verte est posée à plat sur le sol, sous les voies, tournée vers le haut", () => {
        const geometry = buildVegetation([square(5)], route);
        expect(geometry.getAttribute("position").count).toBe(6);
        geometry.computeBoundingBox();
        expect(geometry.boundingBox?.min.y).toBeCloseTo(0.03);
        expect(geometry.boundingBox?.max.y).toBeCloseTo(0.03);
        expect(geometry.getAttribute("normal").getY(0)).toBe(1);
    });
    it("APP-003: chaque famille a sa teinte ; les surfaces sont plafonnées ; sans rien, un maillage vide", () => {
        const red = (kind) => buildVegetation([square(5, kind)], route).getAttribute("color").getX(0);
        expect(new Set(["grass", "park", "garden", "wood"].map((k) => red(k))).size).toBe(4);
        expect(count(Array.from({ length: MAX_AREAS + 20 }, (_, i) => square(i + 1)))).toBe(MAX_AREAS * 6);
        expect(count([{ kind: "grass", ring: square(0).ring.slice(0, 3) }])).toBe(0);
        expect(count([])).toBe(0);
    });
    it("APP-003: une haie taillée, basse, dans l'axe de sa ligne, qui la remplit sans déborder", () => {
        const hedge = partsAlong([line(4, 11)], "hedge", HEDGE_STEP_M, route, HEDGE_DEPTH);
        expect(hedge).toHaveLength(Math.round(11 / HEDGE_STEP_M));
        const b = box(hedge);
        // La ligne va vers le nord : la haie s'allonge en z, mince en x autour de x = 4.
        expect(b.max.z - b.min.z).toBeGreaterThan(10);
        expect(b.max.x - b.min.x).toBeLessThan(1.5);
        expect(b.max.y).toBeCloseTo(HEDGE_HEIGHT_M, 1);
    });
    it("APP-003: une clôture en planches, section après section ; lignes nulles ou d'un point ignorées ; sections plafonnées", () => {
        const fence = partsAlong([line(6, 2 * FENCE_STEP_M), { points: [{ x: 1, z: 1 }] }, { points: [{ x: 3, z: 3 }, { x: 3, z: 3 }] }], "fence", FENCE_STEP_M, route);
        expect(fence).toHaveLength(2);
        expect(box(fence).max.y).toBeCloseTo(1.4, 1);
        const many = Array.from({ length: 300 }, (_, i) => line(i + 1, 10));
        expect(partsAlong(many, "fence", FENCE_STEP_M, route).length).toBeLessThanOrEqual(MAX_LINE_PIECES);
        expect(partsAlong(many, "fence", FENCE_STEP_M, route, 1, 8)).toHaveLength(8);
    });
});
