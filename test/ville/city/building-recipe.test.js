import { describe, expect, it } from "../../helpers/vitest.js";
import { DEFAULT_BUILDINGS, readBuildings } from "../../../ville/js/city/building-style.js";
import { FRIEZE_DROP_M, VERANDA_DEPTH_M, addVeranda } from "../../../ville/js/city/facade-veranda.js";
import { addWall } from "../../../ville/js/city/facade-parts.js";
import { planFacade } from "../../../ville/js/city/facade-plan.js";
import { RECIPE, buildingRecipeOf, readRecipe } from "../../../ville/js/city/region-palette.js";
import { newSoup } from "../../../ville/js/city/soup.js";
const house = (id) => ({ id, heightM: 6, levels: 2, kind: "house", footprint: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 8 }, { x: 0, z: 8 }] });
const wall = (length) => ({ from: { x: 0, z: 0 }, ux: 1, uz: 0, nx: 0, nz: 1, length });
const drawing = (plan, left = 10000) => ({ soup: newSoup(), plan, left, light: () => 1, heightM: plan.floors * plan.floorM });
const plan = { floors: 2, floorM: 3, palette: { accent: 0x2f8f5a, trim: 0xffffff } };
describe("recette des bâtiments", () => {
    it("APP-008: volets et balcons par défaut ; la recette complète ce qu'elle ne dit pas, refuse une clé inconnue ou mal formée", () => {
        expect(DEFAULT_BUILDINGS).toEqual({ volets: true, balcons: true, escalierSecours: false, enseignes: false, varangue: 0, azulejos: 0, moucharabieh: 0, reflet: 0,
            matieres: { provencale: ["enduit"], village: ["enduit", "bois"], ancien: ["enduit", "pierre"], recent: ["enduit"] } });
        expect(readBuildings({ varangue: 0.5 })).toEqual({ ...DEFAULT_BUILDINGS, varangue: 0.5 });
        for (const bad of [null, [], { varangue: 2 }, { volets: "oui" }, { tourelle: true }])
            expect(readBuildings(bad)).toBeUndefined();
        expect(() => readRecipe({ regions: { ailleurs: { ...RECIPE.regions.ailleurs, batiments: { value: { tourelle: true }, origin: "regle" } } } })).toThrow("batiments : valeur invalide");
    });
    it("APP-008: New York garde ses escaliers de secours et ses enseignes, sans volets ni balcons ; l'océan Indien a ses varangues", () => {
        expect(buildingRecipeOf("amerique-nord")).toEqual({ ...DEFAULT_BUILDINGS, volets: false, balcons: false, escalierSecours: true, enseignes: true, reflet: 0.35,
            matieres: { provencale: ["enduit"], village: ["bois", "enduit"], ancien: ["brique", "enduit"], recent: ["enduit", "brique"] } });
        expect(buildingRecipeOf("ailleurs")).toEqual({ ...DEFAULT_BUILDINGS, reflet: 0.4 });
        expect(buildingRecipeOf("ocean-indien").varangue).toBeGreaterThan(0);
        const plans = Array.from({ length: 60 }, (_, i) => planFacade(house(i + 1), "ocean-indien", 0));
        const share = plans.filter((p) => p.veranda).length / plans.length;
        expect(share).toBeGreaterThan(0.3);
        expect(share).toBeLessThan(0.9);
        expect(Array.from({ length: 60 }, (_, i) => planFacade(house(i + 1), "provence", 0)).some((p) => p.veranda)).toBe(false);
        // Une tour n'a pas de varangue.
        expect(Array.from({ length: 30 }, (_, i) => planFacade({ ...house(i + 1), heightM: 30, levels: 9 }, "ocean-indien", 0)).some((p) => p.veranda)).toBe(false);
    });
    it("APP-008: la varangue : toit en pente devant le mur, poteaux jusqu'au sol, frise de lambrequins qui pend sous le bord", () => {
        const d = drawing(plan);
        addVeranda(d, wall(8));
        const ys = d.soup.positions.filter((_, i) => i % 3 === 1);
        const zs = d.soup.positions.filter((_, i) => i % 3 === 2);
        expect(Math.min(...ys)).toBe(0);
        expect(Math.max(...zs)).toBeGreaterThan(VERANDA_DEPTH_M);
        expect(ys.some((y) => Math.abs(y - (2.5 - FRIEZE_DROP_M)) < 1e-6)).toBe(true);
        // Mur trop court, plafond vide : rien ; plafond à peine suffisant : le toit, puis ce qui tient.
        for (const [length, left] of [[1, 10000], [8, 0]]) {
            const none = drawing(plan, left);
            addVeranda(none, wall(length));
            expect(none.soup.positions).toHaveLength(0);
        }
        const short = drawing(plan, 6);
        addVeranda(short, wall(8));
        expect(short.soup.positions.length / 9).toBe(4);
        const lace = drawing(plan, 4 + 4 * 4 + 3);
        addVeranda(lace, wall(8));
        expect(lace.left).toBe(0);
    });
    it("APP-008: la varangue se pose sur le mur de la porte seulement", () => {
        const veranda = { ...planFacade(house(1), "ocean-indien", 0), veranda: true, shop: false, cornice: 0, balcony: 0, shutters: undefined };
        const [front, side] = [drawing(veranda), drawing(veranda)];
        addWall(front, wall(8), true);
        addWall(side, wall(8), false);
        const deep = (d) => d.soup.positions.filter((_, i) => i % 3 === 2).some((z) => z > VERANDA_DEPTH_M);
        expect([deep(front), deep(side)]).toEqual([true, false]);
    });
});
