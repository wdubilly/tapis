import { describe, expect, it } from "../../helpers/vitest.js";
import { buildRoadsGeometry } from "../../../ville/js/city/roads.js";
import { buildWalkways, lookOf } from "../../../ville/js/city/walkways.js";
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
    it("APP-009: trottoir et arête des bordures prennent les teintes `pieton` et `lisere` de la région, sinon la pierre claire", () => {
        const plain = lookOf(), own = lookOf({ pieton: 0xf0d8cf, lisere: 0xf2c230 });
        expect(own.pavement.getHex()).toBe(0xf0d8cf);
        expect(own.edge.getHex()).toBe(0xf2c230);
        expect(plain.pavement.getHex()).not.toBe(own.pavement.getHex());
        const route = { points: [{ x: 0, z: 0, kerb: true }, { x: 10, z: 0, kerb: true }, { x: 20, z: 0 }] };
        const sidewalk = { highway: "residential", sidewalk: "both", points: [{ x: 0, z: 5 }, { x: 10, z: 5 }] };
        const colours = (look) => new Set(Array.from({ length: buildWalkways([sidewalk], route, look).colors.length / 3 }, (_, i) => i).map((i) => buildWalkways([sidewalk], route, look).colors.slice(i * 3, i * 3 + 3).map((c) => c.toFixed(3)).join()));
        const yellow = [own.edge.r, own.edge.g, own.edge.b].map((c) => c.toFixed(3)).join();
        expect(colours(own).has(yellow)).toBe(true);
        expect(colours(undefined).has(yellow)).toBe(false);
        expect(() => readRecipe({ regions: { ailleurs: { palette: { value: { ground: 1, road: 2, buildings: [3], lisere: "jaune" }, origin: "regle" }, facadeSet: { value: "base", origin: "regle" }, figurants: { value: { conduite: "droite" }, origin: "regle" } } } })).toThrow("palette : valeur invalide");
    });
});
