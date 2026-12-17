import { describe, expect, it } from "../../helpers/vitest.js";
import { buildRoadsGeometry } from "../../../ville/js/city/roads.js";
import { RECIPE, readRecipe } from "../../../ville/js/city/region-palette.js";
const road = (highway) => ({ id: 7, highway, points: [{ x: 0, z: 0 }, { x: 20, z: 0 }] });
const firstColour = (geometry) => Array.from(geometry.getAttribute("color").array.slice(0, 3)).map((c) => Math.round(c * 255));
describe("dalles des voies piétonnes, teinte de la région", () => {
    it("APP-009: une voie piétonne prend la teinte `pieton` de la palette ; une rue la garde ; sans teinte, rien ne change", () => {
        const rose = 0xf0d8cf;
        const slab = firstColour(buildRoadsGeometry([road("pedestrian")], 0x5c5d63, undefined, undefined, rose));
        expect(slab[0]).toBeGreaterThan(200);
        expect(slab[0]).toBeGreaterThan(slab[2]);   // rose : plus de rouge que de bleu
        const street = firstColour(buildRoadsGeometry([road("residential")], 0x5c5d63, undefined, undefined, rose));
        expect(street[0]).toBeLessThan(120);
        expect(firstColour(buildRoadsGeometry([road("pedestrian")], 0x5c5d63))).not.toEqual(slab);
    });
    it("APP-008: la palette accepte une teinte piétonne facultative, et la refuse mal formée ; Port-Louis a ses dalles roses", () => {
        expect(RECIPE.regions["ocean-indien"].palette.value.pieton).toBe(0xf0d8cf);
        expect(RECIPE.regions.ailleurs.palette.value.pieton).toBeUndefined();
        const ailleurs = (pieton) => ({ regions: { ailleurs: { palette: { value: { ground: 1, road: 2, buildings: [3], pieton }, origin: "regle" }, facadeSet: { value: "base", origin: "regle" }, figurants: { value: { conduite: "droite" }, origin: "regle" } } } });
        expect(() => readRecipe(ailleurs("rose"))).toThrow("palette : valeur invalide");
        expect(readRecipe(ailleurs(5)).regions.ailleurs.palette.value.pieton).toBe(5);
    });
});
