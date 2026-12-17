import { describe, expect, it } from "../../helpers/vitest.js";
import { FURNITURE_RECIPES, RECIPE_KINDS, SHAPES, partGeometry, readFurnitureRecipes, recipeParts } from "../../../ville/js/city/furniture-recipes.js";
import { STYLISED_FURNITURE } from "../../../ville/js/city/furniture.js";
import { readDecor, DEFAULT_DECOR } from "../../../ville/js/city/decor-style.js";
import { RECIPE, readRecipe, recipeFor, styleOf } from "../../../ville/js/city/region-palette.js";
const part = (extra) => ({ forme: "boite", taille: [1, 1, 1], a: [0, 0.5, 0], teinte: "#ff0000", ...extra });
const ys = (g) => Array.from(g.getAttribute("position").array).filter((_, i) => i % 3 === 1);
describe("mobilier par recettes", () => {
    it("APP-009: chaque recette livrée s'assemble en une géométrie posée au sol, colorée par sommet, et entre dans le mobilier stylisé", () => {
        expect(RECIPE_KINDS).toEqual(expect.arrayContaining(["parasol", "transat", "rocher", "poste-secours", "pot-fleuri", "banc-pierre", "borne-incendie", "banc-bois", "jarre"]));
        for (const kind of RECIPE_KINDS) {
            const [g] = recipeParts(kind);
            // Au sol, les rochers un peu enfoncés (ils paraissent posés).
            expect(Math.min(...ys(g))).toBeGreaterThanOrEqual(kind === "rocher" ? -0.3 : -0.05);
            expect(g.getAttribute("color").count).toBe(g.getAttribute("position").count);
            expect(STYLISED_FURNITURE[kind]()).toHaveLength(1);
        }
        // Chaque pose a sa copie : la tourner ne touche pas la suivante.
        recipeParts("parasol")[0].translate(0, 10, 0);
        expect(Math.min(...ys(recipeParts("parasol")[0]))).toBeLessThan(1);
    });
    it("APP-009: toutes les formes, inclinaison, étirement, arrondi ; les rayures alternent d'un pan à l'autre", () => {
        expect(Object.keys(SHAPES)).toEqual(["boite", "cylindre", "cone", "boule", "anneau"]);
        const shapes = [part({ arrondi: 0.1 }), part({ forme: "cylindre", taille: [1, 1, 2], segments: 6 }), part({ forme: "boule", taille: [1], facettes: true, echelle: [2, 1, 1] }), part({ forme: "anneau", taille: [1, 0.2], incline: [90, 0, 0] })];
        for (const p of shapes)
            expect(partGeometry(p).getAttribute("position").count).toBeGreaterThan(0);
        const striped = partGeometry({ forme: "cone", taille: [1, 0.5], a: [0, 2, 0], rayures: ["#ff0000", "#0000ff"], segments: 4 });
        const colors = striped.getAttribute("color");
        expect(colors.getX(0)).toBeGreaterThan(colors.getZ(0));
        expect(colors.getZ(6)).toBeGreaterThan(colors.getX(6));
        const own = { cube: { parties: [part({})] } };
        expect(Math.max(...ys(recipeParts("cube", readFurnitureRecipes(own))[0]))).toBeCloseTo(1);
    });
    it("APP-009: une recette mal formée est refusée en nommant l'objet", () => {
        expect(() => readFurnitureRecipes(null)).toThrow("mobilier : recettes attendues");
        for (const bad of [{}, { parties: [] }, { parties: [part({ forme: "pyramide" })] }, { parties: [part({ taille: [1, 1] })] }, { parties: [part({ taille: [1, -1, 1] })] },
            { parties: [part({ a: [0, 0] })] }, { parties: [part({ teinte: "rouge" })] }, { parties: [part({ rayures: ["#ffffff", "#000000"] })] }, { parties: [part({ incline: [1] })] },
            { parties: [part({ echelle: "x" })] }, { parties: [part({ segments: 2 })] }, { parties: [part({ arrondi: 0 })] }, { parties: [null] }])
            expect(() => readFurnitureRecipes({ objet: bad })).toThrow("mobilier objet : recette invalide");
        expect(FURNITURE_RECIPES.parasol.parties.length).toBeGreaterThan(1);
    });
    it("APP-009: le décor d'une région nomme des objets des recettes avec leur poids, et une densité de 0 à 3", () => {
        expect(readDecor({ objets: [{ nom: "parasol", poids: 2, autre: 1 }], densite: 1 })).toEqual({ objets: [{ nom: "parasol", poids: 2 }], densite: 1 });
        for (const bad of [null, { objets: [], densite: 4 }, { objets: [], densite: -1 }, { objets: "x", densite: 1 }, { objets: [{ nom: "fusee", poids: 1 }], densite: 1 }, { objets: [{ nom: "parasol", poids: 0 }], densite: 1 }, { objets: [null], densite: 1 }])
            expect(readDecor(bad)).toBeUndefined();
        expect(() => readRecipe({ regions: { ailleurs: { ...RECIPE.regions.ailleurs, decor: { value: { objets: [], densite: 9 }, origin: "regle" } } } })).toThrow("decor : valeur invalide");
        // Port-Louis (océan Indien) a sa plage, Doha (golfe) ses jarres, New York ses bornes d'incendie ; sans réglage, aucun décor.
        expect(styleOf([57.5, -20.16]).decor.objets.map((o) => o.nom)).toContain("parasol");
        expect(styleOf([51.53, 25.29]).decor.objets.map((o) => o.nom)).toContain("jarre");
        expect(styleOf([-73.98, 40.76]).decor.objets.map((o) => o.nom)).toContain("borne-incendie");
        const bare = readRecipe({ regions: { ailleurs: { palette: RECIPE.regions.ailleurs.palette, facadeSet: RECIPE.regions.ailleurs.facadeSet, figurants: RECIPE.regions.ailleurs.figurants } } });
        expect(recipeFor(bare, "golfe").decor.value).toEqual(DEFAULT_DECOR);
    });
});
