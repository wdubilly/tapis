import { describe, expect, it } from "../../helpers/vitest.js";
import base from "../../../ville/assets/recette-regions.json" with { type: "json" };
import suite from "../../../ville/assets/recette-regions-suite.json" with { type: "json" };
import { regionOf } from "../../../ville/js/city/facade-family.js";
import { FACADE_SETS } from "../../../ville/js/city/recipe-data.js";
import { RECIPE, RECIPE_DATA, buildingsAt, paletteOf, recipeFor, styleOf, vegetationOf, wallMaterialsAt } from "../../../ville/js/city/region-palette.js";
import { DEFAULT_BUILDINGS, readBuildings } from "../../../ville/js/city/building-style.js";
import { RECIPE_MATERIALS, recipeLibrary } from "../../../ville/js/city/material-recipe.js";
import { TOPS } from "../../../ville/js/city/building-tops.js";
import { shopOf } from "../../../ville/js/city/shop-rules.js";
const NEW = ["royaume-uni", "espagne", "japon", "pays-bas", "maghreb", "floride"];
const LONDRES = [-0.13, 51.51], BARCELONE = [2.17, 41.39], TOKYO = [139.69, 35.69], AMSTERDAM = [4.9, 52.37], MARRAKECH = [-7.99, 31.63], MIAMI = [-80.19, 25.77];
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const light = (c) => rgb(c).reduce((a, b) => a + b, 0) / 3;
describe("régions de la suite de la recette", () => {
    it("les grandes villes à venir tombent dans leur région, sans déborder sur les voisines", () => {
        const at = { royaume: [LONDRES, [-0.14, 50.82], [1.31, 51.13], [-6.26, 53.35]], espagne: [BARCELONE, [-3.7, 40.42], [-2.93, 43.26], [-4.42, 36.72]],
            japon: [TOKYO, [130.4, 33.59], [141.35, 43.06], [127.68, 26.21]], pays: [AMSTERDAM], maghreb: [MARRAKECH, [-5.8, 35.77], [3.06, 36.75], [10.18, 36.8]], floride: [MIAMI, [-81.38, 28.54]] };
        const names = { royaume: "royaume-uni", pays: "pays-bas" };
        for (const [key, list] of Object.entries(at))
            for (const origin of list)
                expect([origin, regionOf(origin)]).toEqual([origin, names[key] ?? key]);
        // les voisines gardent la leur : Calais, Bruxelles, Perpignan, Bayonne, Palerme, Porto, New York, Atlanta ; la Corée reste « ailleurs »
        const keep = [[[1.85, 50.95], "france-nord"], [[4.35, 50.85], "france-nord"], [[2.9, 42.7], "ailleurs"], [[-1.47, 43.49], "ailleurs"], [[13.36, 38.12], "italie"],
            [[-8.61, 41.14], "portugal"], [[-73.98, 40.76], "amerique-nord"], [[-84.39, 33.75], "amerique-nord"], [[129.07, 35.1], "ailleurs"], [[126.98, 37.57], "ailleurs"]];
        for (const [origin, region] of keep)
            expect([origin, regionOf(origin)]).toEqual([origin, region]);
    });
    it("chaque nouvelle région est complète, lue sans écart, et ne recouvre aucune région du premier fichier", () => {
        expect(Object.keys(suite.regions)).toEqual(NEW);
        expect(Object.keys(base.regions).filter((name) => name in suite.regions)).toEqual([]);
        expect(Object.keys(RECIPE.regions)).toEqual(Object.keys(RECIPE_DATA.regions));
        for (const name of NEW) {
            const raw = suite.regions[name], read = RECIPE.regions[name];
            expect(Object.keys(read).sort()).toEqual(Object.keys(raw).sort());   // rien d'écarté par la lecture tolérante
            for (const key of ["palette", "facadeSet", "figurants", "sols", "vegetation", "eau", "ambiance", "decor", "batiments", "faune", "hauteur", "sons"])
                expect([name, key, read[key]?.origin]).toEqual([name, key, "regle"]);
            expect(read.palette.value.buildings.length).toBeGreaterThanOrEqual(4);
            expect(read.palette.value.herbe).toBeDefined();
            expect(FACADE_SETS[read.facadeSet.value]).toBeDefined();
            expect(TOPS[name]).toBeDefined();
            expect(shopOf({ id: 1, kind: "yes", footprint: [{ x: 0, z: 0 }] }, name, 2).entryM).toBeGreaterThan(1);
        }
    });
    it("les teintes suivent les villes : Londres grise et en brique, Tokyo claire, Amsterdam sombre, Marrakech ocre-rouge, Miami pastel", () => {
        expect(styleOf(LONDRES).ambiance.nuages).toBeGreaterThan(styleOf(BARCELONE).ambiance.nuages);
        expect(recipeFor(RECIPE, "royaume-uni").figurants.value.conduite).toBe("gauche");
        expect(recipeFor(RECIPE, "japon").figurants.value.conduite).toBe("gauche");
        expect(buildingsAt(TOKYO).enseignes).toBe(true); expect(buildingsAt(TOKYO).matieres.recent).not.toContain("brique");
        expect(Math.max(...paletteOf(TOKYO).buildings.map(light))).toBeGreaterThan(220);
        const dark = paletteOf(AMSTERDAM).buildings.filter((c) => light(c) < 120);
        expect(dark.length).toBeGreaterThanOrEqual(3);
        expect(FACADE_SETS["pays-bas"].ancien.every((p) => light(p.trim) > 230)).toBe(true);   // encadrements blancs
        for (const c of paletteOf(MARRAKECH).buildings) {
            const [r, g, b] = rgb(c);
            expect(r > g && g > b).toBe(true);
        }
        expect(recipeFor(RECIPE, "maghreb").facadeSet.value).toBe("golfe");
        expect(paletteOf(MIAMI).buildings.every((c) => light(c) > 190)).toBe(true);
        expect(vegetationOf(MIAMI).essences.palmier).toBeGreaterThan(vegetationOf(MIAMI).essences.feuillu);
        expect(vegetationOf(MARRAKECH).essences.palmier).toBeGreaterThan(0);
        expect(styleOf(MIAMI).rivage).not.toBeNull();
    });
    it("APP-008: la brique d'une région peut porter ses propres teintes (brique jaune de Londres, brique sombre d'Amsterdam)", () => {
        expect(readBuildings({ briques: [0xc9a66b] })).toEqual({ ...DEFAULT_BUILDINGS, briques: [0xc9a66b] });
        for (const bad of [{ briques: [] }, { briques: [-1] }, { briques: "jaune" }, { briques: [1.5] }])
            expect(readBuildings(bad)).toBeUndefined();
        const london = wallMaterialsAt(LONDRES, [0xe4ded0]).library, brick = london.materials.find((m) => m.id === "brique");
        expect(brick.tints).toEqual(buildingsAt(LONDRES).briques); expect(brick.tints).toContain(0xc9a66b);
        expect(london.materials.find((m) => m.id === "enduit").tints).toEqual([0xe4ded0]);   // les autres matières gardent les murs
        expect(wallMaterialsAt(AMSTERDAM, [0xe8e4da]).library.materials.find((m) => m.id === "brique").tints).toEqual(buildingsAt(AMSTERDAM).briques);
        const plain = recipeLibrary({ provencale: ["enduit"], village: ["brique"], ancien: ["brique"], recent: ["enduit"] }, [1]).library;
        expect(plain.materials.find((m) => m.id === "brique").tints).toEqual(RECIPE_MATERIALS.brique.tints);
    });
    it("une région sans règle de boutiques prend celle d'« ailleurs » au lieu d'échouer", () => {
        const b = { id: 7, kind: "retail", footprint: [{ x: 0, z: 0 }] };
        expect(shopOf(b, "inconnue", 1)).toEqual(shopOf(b, "ailleurs", 1));
    });
});
