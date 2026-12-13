import { describe, expect, it } from "../../helpers/vitest.js";
import { BufferGeometry } from "three";
import { DEFAULT_VEGETATION, ESSENCES, essenceOf, readVegetation } from "../../../ville/js/city/vegetation-region.js";
import { RECIPE, readRecipe, recipeFor, vegetationOf } from "../../../ville/js/city/region-palette.js";
import { FRONDS, FROND_SEGMENTS, PALM_SHAPES, TRUNK_RINGS, TRUNK_SIDES, palmGeometry, palmVariants } from "../../../ville/js/city/palm.js";
import { buildTrees, regionalPack } from "../../../ville/js/city/props.js";
import { buildPackTrees } from "../../../ville/js/city/tree-instances.js";
import { createPath } from "../../../ville/js/route/path.js";
import { testPack } from "../doubles/tree-pack-double.js";

const DOHA = [51.53, 25.29], PUNE = [73.85, 18.52], ROME = [12.48, 41.9], PARIS = [2.35, 48.85];
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]);
const trees = Array.from({ length: 200 }, (_, i) => ({ kind: "tree", source: "osm", at: { x: 3 + (i % 20) * 2.3, z: -Math.floor(i / 20) * 7.1 } }));
const instances = (o) => (o.isInstancedMesh ? o.count : o.children.reduce((sum, c) => sum + instances(c), 0));
const byEssence = (group) => {
    const out = { palmier: 0, feuillu: 0 };
    for (const m of group.children.filter((c) => !c.name.startsWith("arbres-feuillage")))
        out[m.name.includes("palmier") ? "palmier" : "feuillu"] += m.count;
    return out;
};

describe("végétation régionale (gen-07)", () => {
    it("APP-003: lit la végétation d'une recette ; refuse une essence inconnue, un poids nul ou une densité hors bornes", () => {
        expect(readVegetation({ essences: { palmier: 2, feuillu: 1 }, jardinieres: 1, buissons: 0 })).toEqual({ essences: { palmier: 2, feuillu: 1 }, jardinieres: 1, buissons: 0 });
        for (const bad of [null, [], { essences: [] }, { essences: {}, jardinieres: 1, buissons: 1 }, { essences: { cactus: 1 }, jardinieres: 1, buissons: 1 },
            { essences: { feuillu: 0 }, jardinieres: 1, buissons: 1 }, { essences: { feuillu: Infinity }, jardinieres: 1, buissons: 1 },
            { essences: { feuillu: 1 }, jardinieres: -1, buissons: 1 }, { essences: { feuillu: 1 }, jardinieres: 1, buissons: 5 }, { essences: { feuillu: 1 }, jardinieres: "1", buissons: 1 }])
            expect(readVegetation(bad)).toBeUndefined();
        expect(ESSENCES).toEqual(["feuillu", "palmier"]);
    });
    it("APP-003: les essences viennent de la région du lieu, avec repli sur « ailleurs », puis sur le moteur ; aucune n'est écrite par ville", () => {
        expect(vegetationOf(DOHA).essences).toEqual({ palmier: 3, feuillu: 1 });
        expect(vegetationOf(PUNE).essences).toEqual({ feuillu: 4, palmier: 1 });
        expect(vegetationOf(ROME).essences).toEqual({ feuillu: 5, palmier: 1 });
        expect(vegetationOf(PARIS)).toEqual(RECIPE.regions.ailleurs.vegetation.value);
        const base = { palette: RECIPE.regions.ailleurs.palette, facadeSet: RECIPE.regions.ailleurs.facadeSet, figurants: RECIPE.regions.ailleurs.figurants };
        const bare = readRecipe({ regions: { ailleurs: base } });
        expect(recipeFor(bare, "golfe").vegetation).toEqual({ value: DEFAULT_VEGETATION, origin: "regle" });
        expect(DEFAULT_VEGETATION).toEqual({ essences: { feuillu: 1 }, jardinieres: 0, buissons: 0 });
        expect(() => readRecipe({ regions: { ailleurs: base, golfe: { vegetation: { value: { essences: { cactus: 1 } }, origin: "regle" } } } })).toThrow("vegetation : valeur invalide");
    });
    it("tire l'essence d'une graine selon les poids, parmi les essences qui ont des modèles", () => {
        const seen = { palmier: 0, feuillu: 0 };
        for (let s = 0; s < 10007; s += 7)
            seen[essenceOf(s, { palmier: 3, feuillu: 1 }, ["feuillu", "palmier"])]++;
        expect(seen.palmier / (seen.palmier + seen.feuillu)).toBeCloseTo(0.75, 1);
        expect(essenceOf(5, { palmier: 3 }, ["feuillu"])).toBe("feuillu");
        expect(essenceOf(10006, { feuillu: 1 }, ["feuillu", "palmier"])).toBe("feuillu");
    });
    it("APP-003: un palmier est produit par code, léger, pied au sol ; trois variantes de l'essence « palmier »", () => {
        const g = palmGeometry(PALM_SHAPES[1]);
        expect(g).toBeInstanceOf(BufferGeometry);
        expect(g.getAttribute("position").count / 3).toBe(TRUNK_RINGS * TRUNK_SIDES * 2 + FRONDS * FROND_SEGMENTS * 4);
        g.computeBoundingBox();
        expect(g.boundingBox.min.y).toBeCloseTo(0);
        expect(g.boundingBox.max.y).toBeGreaterThan(PALM_SHAPES[1].height);
        const variants = palmVariants();
        expect(variants.map((v) => [v.name, v.essence, v.leaves])).toEqual([["palmier-1", "palmier", null], ["palmier-2", "palmier", null], ["palmier-3", "palmier", null]]);
    });
    it("APP-003: le pack de la région ajoute les palmiers voulus ; sans pack, l'arbre simple tient lieu de feuillu", async () => {
        const pack = await testPack();
        expect(regionalPack(pack, { feuillu: 1 })).toBe(pack);
        expect(regionalPack(undefined, { feuillu: 1 })).toBeUndefined();
        expect(regionalPack(pack, { palmier: 1 }).variants.map((v) => v.essence ?? "feuillu")).toEqual(["feuillu", "feuillu", "feuillu", "palmier", "palmier", "palmier"]);
        const simple = regionalPack(undefined, { palmier: 1, feuillu: 1 });
        expect(simple.variants[0].name).toBe("feuillu-simple");
        const group = buildTrees(trees, route, undefined, 300, [], { essences: { palmier: 1, feuillu: 1 }, jardinieres: 0, buissons: 0 });
        expect(instances(group)).toBe(trees.length);
        const split = byEssence(group);
        expect(split.palmier).toBeGreaterThan(50);
        expect(split.feuillu).toBeGreaterThan(50);
    });
    it("APP-003: le placement est déterministe ; la région du golfe a surtout des palmiers, celle de l'Inde surtout des feuillus", async () => {
        const pack = await testPack();
        const gulf = byEssence(buildPackTrees(trees, regionalPack(pack, vegetationOf(DOHA).essences), vegetationOf(DOHA).essences));
        const india = byEssence(buildPackTrees(trees, regionalPack(pack, vegetationOf(PUNE).essences), vegetationOf(PUNE).essences));
        expect(gulf.palmier).toBeGreaterThan(gulf.feuillu);
        expect(india.feuillu).toBeGreaterThan(india.palmier);
        expect(byEssence(buildPackTrees(trees, regionalPack(pack, vegetationOf(DOHA).essences), vegetationOf(DOHA).essences))).toEqual(gulf);
        expect(byEssence(buildPackTrees(trees, pack))).toEqual({ palmier: 0, feuillu: trees.length }); // sans essences : tous feuillus, comme avant
    });
});
