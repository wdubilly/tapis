import { describe, expect, it } from "../../helpers/vitest.js";
import { Box3 } from "three";
import { WALKER_NAME, buildWalker } from "../../../ville/js/pc/walker.js";
describe("personnage", () => {
    it("un adulte debout en (0, 0, 0), de taille humaine, qui projette une ombre", () => {
        const w = buildWalker();
        expect(w.root.name).toBe(WALKER_NAME);
        const box = new Box3().setFromObject(w.root);
        expect(box.min.y).toBeGreaterThan(-0.05); expect(box.min.y).toBeLessThan(0.05);
        expect(box.max.y).toBeGreaterThan(1.6); expect(box.max.y).toBeLessThan(1.85);
        let casting = 0; w.root.traverse((o) => { if (o.castShadow) casting++; });
        expect(casting).toBeGreaterThanOrEqual(7);
    });
    it("pose : jambes et bras pivotent à contre-temps, le buste se penche et rebondit", () => {
        const w = buildWalker();
        const s = w.pose(0.25, 1.4, 5);
        expect(w.parts.legL.rotation.x).toBeCloseTo(s.legL); expect(w.parts.legR.rotation.x).toBeCloseTo(-s.legL);
        expect(w.parts.armL.rotation.x).toBeCloseTo(s.armL); expect(w.parts.armR.rotation.x).toBeCloseTo(-s.armL);
        expect(w.root.children[0].rotation.x).toBeCloseTo(-s.lean); expect(w.root.children[0].position.y).toBeCloseTo(s.bob);
        w.pose(0.25, 0, 0); expect(w.parts.legL.rotation.x).toBe(0); expect(w.root.children[0].rotation.x).toBeCloseTo(0);
    });
});
