import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { GATE_CLEAR_M, partsAlong } from "../../../ville/js/city/along-lines.js";
import { FENCE_STEP_M } from "../../../ville/js/city/planters.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]);
describe("clôtures et haies le long du parcours", () => {
    it("une clôture qui coupe le chemin s'ouvre : aucune section à moins de GATE_CLEAR_M de l'axe, les autres restent", () => {
        const across = { points: [{ x: -10, z: -20 }, { x: 10, z: -20 }] };
        const parts = partsAlong([across], "fence", FENCE_STEP_M, route);
        const whole = partsAlong([{ points: [{ x: 4, z: -20 }, { x: 24, z: -20 }] }], "fence", FENCE_STEP_M, route);
        expect(parts.length).toBeGreaterThan(0); expect(parts.length).toBeLessThan(whole.length);
        // aucun morceau ne couvre le passage : aucune section ne mord sur les GATE_CLEAR_M de chaque côté de l'axe
        const xs = parts.flatMap((g) => { g.computeBoundingBox(); return [g.boundingBox.min.x, g.boundingBox.max.x]; });
        const gaps = xs.filter((x) => Math.abs(x) < GATE_CLEAR_M - 0.01);
        expect(gaps).toHaveLength(0);
    });
    it("une clôture qui longe le chemin à distance reste entière", () => {
        const beside = { points: [{ x: 4, z: -20 }, { x: 4, z: -40 }] };
        expect(partsAlong([beside], "fence", FENCE_STEP_M, route).length).toBe(partsAlong([{ points: [{ x: 14, z: -20 }, { x: 14, z: -40 }] }], "fence", FENCE_STEP_M, route).length);
    });
});
