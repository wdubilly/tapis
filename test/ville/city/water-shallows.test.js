import { describe, expect, it } from "../../helpers/vitest.js";
import { Color } from "three";
import { SHALLOW_DISTANCE_M, SHALLOW_M, addShallows, signedArea } from "../../../ville/js/city/water-shallows.js";
import { buildWater } from "../../../ville/js/city/water.js";
import { RECIPE, readRecipe, styleOf } from "../../../ville/js/city/region-palette.js";
import { newSoup } from "../../../ville/js/city/soup.js";
const ring = (x0, z0, x1, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }, { x: x0, z: z0 }];
const route = { points: [{ x: 0, z: -5 }, { x: 100, z: -5 }] };
const deep = new Color(0x1fb0c4);
describe("hauts-fonds", () => {
    it("APP-003: une bande claire du bord de la mer vers le large, vers l'intérieur quel que soit le sens du contour, tournée vers le haut", () => {
        for (const sea of [ring(-1000, 0, 1000, 1200), ring(-1000, 0, 1000, 1200).reverse()]) {
            const soup = newSoup();
            addShallows(soup, [{ rings: [sea] }], route, 0.035, deep, 0xffffff);
            const zs = soup.positions.filter((_, i) => i % 3 === 2);
            // Seul le côté au bord du parcours (z = 0) est assez près : la bande va de 0 à SHALLOW_M dans la mer.
            expect([Math.min(...zs), Math.max(...zs)]).toEqual([0, SHALLOW_M]);
            expect(soup.normals.filter((_, i) => i % 3 === 1).every((y) => y === 1)).toBe(true);
            const shore = soup.colors.slice(0, 3), all = soup.colors.filter((_, i) => i % 3 === 0);
            expect(shore[0]).toBe(1);
            expect(Math.min(...all)).toBeCloseTo(deep.r);
            // Chaque triangle regarde vers le haut.
            for (let t = 0; t < soup.positions.length; t += 9) {
                const [ax, , az, bx, , bz, cx, , cz] = soup.positions.slice(t, t + 9);
                expect((bz - az) * (cx - ax) - (bx - ax) * (cz - az)).toBeGreaterThanOrEqual(0);
            }
        }
        expect(signedArea(ring(0, 0, 1, 1))).toBe(1);
    });
    it("APP-003: rien loin du parcours, sur un côté écarté (coupe de l'extrait) ni sur un côté de longueur nulle", () => {
        const far = newSoup();
        addShallows(far, [{ rings: [ring(0, SHALLOW_DISTANCE_M + 10, 50, SHALLOW_DISTANCE_M + 60)] }], route, 0, deep, 0xffffff);
        expect(far.positions).toHaveLength(0);
        const cut = newSoup();
        addShallows(cut, [{ rings: [ring(0, 0, 100, 60)] }], route, 0, deep, 0xffffff, () => false);
        expect(cut.positions).toHaveLength(0);
        const flat = newSoup();
        addShallows(flat, [{ rings: [[{ x: 0, z: 0 }, { x: 0, z: 0 }]] }], route, 0, deep, 0xffffff);
        expect(flat.positions).toHaveLength(0);
    });
    it("APP-003: la nappe porte les hauts-fonds quand la région en donne la teinte ; l'océan Indien et le Golfe en ont, la Provence non", () => {
        const sea = { kind: "mer", rings: [[{ x: -50, z: 0 }, { x: 150, z: 10 }, { x: 150, z: 80 }, { x: -50, z: 80 }, { x: -50, z: 0 }]] };
        const count = (shallow) => buildWater({ route, areas: [], water: [sea] }, 0x1fb0c4, () => 0, shallow).getObjectByName("nappe").geometry.getAttribute("position").count;
        expect(count(0x9fece0)).toBeGreaterThan(count(null));
        expect(buildWater({ route, areas: [], water: [{ kind: "lac", rings: [ring(0, 0, 10, 10)] }] }, 0x1fb0c4, () => 0, 0x9fece0).getObjectByName("nappe").geometry.getAttribute("position").count).toBe(6);
        expect(styleOf([57.5, -20.16]).rivage).toBe(0x9fece0);
        expect(styleOf([51.53, 25.29]).rivage).not.toBeNull();
        expect(styleOf([5.9, 43.12]).rivage).toBeNull();
        expect(() => readRecipe({ regions: { ailleurs: { ...RECIPE.regions.ailleurs, rivage: { value: "bleu", origin: "regle" } } } })).toThrow("rivage : valeur invalide");
    });
});
