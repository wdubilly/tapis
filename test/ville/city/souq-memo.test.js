import { Window } from "happy-dom";
import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { createSouqScene } from "../../../ville/js/city/souq.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -600 }]);
const wall = { footprint: [{ x: -5, z: -100 }, { x: 5, z: -100 }, { x: 5, z: -90 }, { x: -5, z: -90 }], heightM: 9 };
const souq = {
    origin: [51.5, 25.3], route, palette: { ground: 0x808080, road: 0x202020, buildings: [0xff0000] }, areas: [], hedges: [], buildings: [wall],
    roads: [{ highway: "tertiary", id: 3, points: [{ x: 0, z: 0 }, { x: 0, z: -600 }] }],
    props: [{ kind: "bench", source: "osm", at: { x: 5, z: -10 } }],
};
const doc = () => withCanvasContext(new Window().document);
describe("la scène et la mémoire des calculs", () => {
    it("MEM-006: lampadaires, arbres alignés, forêt et passages sont demandés à la mémoire ; les passages sont gardés en nombres simples, pas en objets three.js", () => {
        const values = {};
        const memo = { get: vi.fn((name, compute) => (values[name] = compute())) };
        createSouqScene(doc(), souq, { memo });
        expect(memo.get.mock.calls.map((c) => c[0]).sort()).toEqual(["forest", "lamps", "passages", "trees"]);
        expect(values.lamps.length).toBeGreaterThan(10);
        expect(values.passages.length).toBeGreaterThan(0);
        for (const piece of values.passages) {
            expect(Array.isArray(piece)).toBe(true);
            expect(piece).toHaveLength(4);
        }
    });
    it("MEM-006: des calculs déjà gardés sont repris tels quels : pas de lampadaire recalculé, le mur du passage est bien ouvert", () => {
        const memo = { get: vi.fn((name) => ({ lamps: [], trees: [], forest: [], passages: [[0, -100, 0, -90]] })[name]) };
        const { furnitureSources, osm } = createSouqScene(doc(), souq, { memo });
        expect(furnitureSources.generated).toBe(0);
        expect(osm.getObjectByName("batiments")).toBeDefined();
    });
    it("MEM-006: sans mémoire, tout est calculé comme avant", () => {
        expect(createSouqScene(doc(), souq).furnitureSources.generated).toBeGreaterThan(10);
    });
});
