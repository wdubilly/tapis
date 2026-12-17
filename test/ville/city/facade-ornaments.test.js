import { describe, expect, it } from "../../helpers/vitest.js";
import { ORIEL_M, TILE_M, addAzulejos, addMashrabiya } from "../../../ville/js/city/facade-ornaments.js";
import { addWall } from "../../../ville/js/city/facade-parts.js";
import { planFacade } from "../../../ville/js/city/facade-plan.js";
import { buildingRecipeOf } from "../../../ville/js/city/region-palette.js";
import { newSoup } from "../../../ville/js/city/soup.js";
const house = (id, levels = 3) => ({ id, heightM: levels * 3, levels, kind: "residential", footprint: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 8 }, { x: 0, z: 8 }] });
const wall = { from: { x: 0, z: 0 }, ux: 1, uz: 0, nx: 0, nz: 1, length: 9 };
const drawing = (plan, left = 10000) => ({ soup: newSoup(), plan, left, light: () => 1, heightM: plan.floors * plan.floorM });
const plan = { floors: 3, floorM: 3, palette: { accent: 0, trim: 0xffffff } };
const share = (region, key, levels) => Array.from({ length: 80 }, (_, i) => planFacade(house(i + 1, levels), region, 0)).filter((p) => p[key]).length / 80;
describe("azulejos et moucharabiehs", () => {
    it("APP-008: la recette les règle par région : azulejos au Portugal, moucharabiehs dans le Golfe, ni l'un ni l'autre ailleurs", () => {
        expect(buildingRecipeOf("portugal").azulejos).toBeGreaterThan(0);
        expect(buildingRecipeOf("golfe").moucharabieh).toBeGreaterThan(0);
        expect(share("portugal", "azulejos")).toBeGreaterThan(0.2);
        expect(share("golfe", "mashrabiya")).toBeGreaterThan(0.2);
        expect(share("golfe", "mashrabiya", 1)).toBe(0);
        expect([share("provence", "azulejos"), share("provence", "mashrabiya")]).toEqual([0, 0]);
    });
    it("APP-008: une colonne de carreaux en losange sur chaque trumeau et chaque étage, collée au mur, tant que le plafond tient", () => {
        const d = drawing(plan);
        addAzulejos(d, wall, [1.5, 4.5, 7.5]);
        // 2 trumeaux × 3 étages × 3 carreaux, 2 triangles chacun.
        expect(d.soup.positions.length / 9).toBe(2 * 3 * 3 * 2);
        const xs = d.soup.positions.filter((_, i) => i % 3 === 0);
        expect(Math.min(...xs)).toBeCloseTo(3 - TILE_M / 2);
        const tight = drawing(plan, 5);
        addAzulejos(tight, wall, [1.5, 4.5, 7.5]);
        expect(tight.soup.positions.length / 9).toBe(4);
    });
    it("APP-008: le moucharabieh fait saillie à l'étage, avec son treillis ; rien sans étage ni plafond", () => {
        const d = drawing(plan);
        addMashrabiya(d, wall, 4.5);
        const ys = d.soup.positions.filter((_, i) => i % 3 === 1);
        const zs = d.soup.positions.filter((_, i) => i % 3 === 2);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(plan.floorM);
        expect(Math.max(...zs)).toBeGreaterThan(ORIEL_M.depth);
        for (const [p, left] of [[{ ...plan, floors: 1 }, 10000], [plan, 9]]) {
            const none = drawing(p, left);
            addMashrabiya(none, wall, 4.5);
            expect(none.soup.positions).toHaveLength(0);
        }
        const bare = drawing(plan, 12);
        addMashrabiya(bare, wall, 4.5);
        expect(bare.soup.positions.length / 9).toBe(10);
    });
    it("APP-008: le mur les pose : azulejos sur tous les murs, moucharabieh sur celui de la porte seulement", () => {
        const base = { ...planFacade(house(1), "portugal", 0), shop: false, cornice: 0, balcony: 0, shutters: undefined, veranda: false };
        const count = (p, door) => { const d = drawing(p); addWall(d, wall, door); return d.soup.positions.length; };
        expect(count({ ...base, azulejos: true, mashrabiya: false }, false)).toBeGreaterThan(count({ ...base, azulejos: false, mashrabiya: false }, false));
        expect(count({ ...base, azulejos: false, mashrabiya: true }, true)).toBeGreaterThan(count({ ...base, azulejos: false, mashrabiya: false }, true));
        expect(count({ ...base, azulejos: false, mashrabiya: true }, false)).toBe(count({ ...base, azulejos: false, mashrabiya: false }, false));
    });
});
