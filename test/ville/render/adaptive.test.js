import { describe, expect, it } from "../../helpers/vitest.js";
import { FLOOR, SLOW_S, STEP, WINDOW, createAdaptive } from "../../../ville/js/render/adaptive.js";
const run = (a, frames, dt, t0 = 0) => { const out = []; for (let i = 0; i <= frames; i += 1) { const r = a.frame(t0 + i * dt); if (r !== null) out.push(r); } return out; };
describe("résolution adaptative", () => {
    it("image fluide : la résolution reste", () => {
        expect(run(createAdaptive(1.5), WINDOW * 4, 1 / 60)).toEqual([]);
    });
    it("image trop lente : le ratio baisse par paliers jusqu'au plancher, puis ne bouge plus", () => {
        const a = createAdaptive(1.5);
        const out = run(a, WINDOW * 8, SLOW_S * 2);
        expect(out[0]).toBe(1.5 - STEP);
        expect(out.at(-1)).toBe(FLOOR);
        expect(out.every((r, i) => i === 0 || r < out[i - 1])).toBe(true);
    });
    it("une image très longue (onglet caché, chargement) ne compte pas", () => {
        const a = createAdaptive(1);
        expect(a.frame(0)).toBe(null);
        expect(a.frame(5)).toBe(null);
        expect(run(a, WINDOW * 2, 1 / 60, 5)).toEqual([]);
    });
});
