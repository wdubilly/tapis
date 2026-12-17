import { describe, expect, it } from "../../helpers/vitest.js";
import { RURAL_TRAFFIC, builtShare, classTraffic, quietFactor } from "../../../ville/js/city/traffic-quiet.js";
describe("la circulation selon la voie", () => {
    it("une nationale est passante, une petite route bien moins ; une bretelle compte comme sa voie, l'inconnu comme une desserte", () => {
        expect([classTraffic("primary"), classTraffic("primary_link"), classTraffic("residential"), classTraffic("bizarre")]).toEqual([1, 1, 0.25, 0.05]);
    });
    it("hors du bâti, la circulation tombe à 10 % ; à moitié bâtie, entre les deux", () => {
        const points = [{ x: 0, z: 0 }, { x: 100, z: 0 }];
        const half = (p) => (p.x < 50 ? [{}] : []);
        expect(builtShare(points, half)).toBe(0.5);
        expect(quietFactor("primary", points, () => [])).toBe(RURAL_TRAFFIC);
        expect(quietFactor("primary", points, () => [{}])).toBe(1);
        expect(quietFactor("residential", points, undefined)).toBe(0.25);   // sans aucun bâtiment : la classe seule
        expect(quietFactor("tertiary", points, half)).toBeCloseTo(0.5 * (RURAL_TRAFFIC + (1 - RURAL_TRAFFIC) / 2));
    });
});
