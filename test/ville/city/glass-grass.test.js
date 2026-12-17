import { describe, expect, it } from "../../helpers/vitest.js";
import { Color } from "three";
import { SKY_GLASS, planFacade } from "../../../ville/js/city/facade-plan.js";
import { buildingRecipeOf, RECIPE, readRecipe } from "../../../ville/js/city/region-palette.js";
import { areaColours, buildVegetation } from "../../../ville/js/city/vegetation.js";
const house = { id: 3, heightM: 9, levels: 3, kind: "residential", footprint: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 8 }, { x: 0, z: 8 }] };
const blue = (hex) => new Color(hex).b;
describe("vitres et pelouses par région", () => {
    it("APP-008: les vitres reflètent le ciel clair pour la part de la recette ; la palette de la région reste la sienne", () => {
        const plan = planFacade(house, "ocean-indien", 0);
        expect(buildingRecipeOf("ocean-indien").reflet).toBeGreaterThan(0);
        expect(plan.glass).not.toBe(plan.palette.glass);
        expect(blue(plan.glass)).toBeGreaterThan(blue(plan.palette.glass));
        expect(blue(plan.glass)).toBeLessThan(SKY_GLASS.b + 1e-6);
        const bare = readRecipe({ regions: { ailleurs: { palette: RECIPE.regions.ailleurs.palette, facadeSet: RECIPE.regions.ailleurs.facadeSet, figurants: RECIPE.regions.ailleurs.figurants } } });
        expect(bare.regions.ailleurs.batiments).toBeUndefined();
    });
    it("APP-003: l'herbe prend la teinte `herbe` de la palette, parc un peu plus sombre, jardin un peu plus jaune ; sans teinte, celles de base", () => {
        const base = areaColours();
        const own = areaColours(0x8fd46a);
        expect(own.grass.getHex()).toBe(0x8fd46a);
        expect(own.park.g).toBeLessThan(own.grass.g);
        expect(own.garden.r).toBeGreaterThan(own.grass.r);
        expect(own.beach).toBe(base.beach);
        const lawn = [{ kind: "grass", ring: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 10 }, { x: 0, z: 0 }] }];
        const route = { points: [{ x: 0, z: 0 }, { x: 5, z: 5 }] };
        const green = (g) => g.getAttribute("color").getY(0);
        expect(green(buildVegetation(lawn, route, 0x8fd46a))).toBeGreaterThan(green(buildVegetation(lawn, route)));
        expect(RECIPE.regions["ocean-indien"].palette.value.herbe).toBe(0x8fd46a);
        const herbe = (v) => ({ regions: { ailleurs: { ...RECIPE.regions.ailleurs, palette: { value: { ground: 1, road: 2, buildings: [3], herbe: v }, origin: "regle" } } } });
        expect(() => readRecipe(herbe("vert"))).toThrow("palette : valeur invalide");
    });
});
