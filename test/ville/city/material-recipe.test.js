import { describe, expect, it } from "../../helpers/vitest.js";
import { readFileSync } from "node:fs";
import { LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from "three";
import { PATTERNS, albedoPixels, noise, normalPixels, patternOf, sample } from "../../../ville/js/city/material-patterns.js";
import { MATERIAL_FAMILIES, RECIPE_MATERIALS, RECIPE_TEXTURE_PX, readMatieres, recipeLibrary, recipeMaterials } from "../../../ville/js/city/material-recipe.js";
import { readBuildings } from "../../../ville/js/city/building-style.js";
import { buildingsAt, wallMaterialsAt } from "../../../ville/js/city/region-palette.js";
import { pickMaterial } from "../../../ville/js/city/material-variation.js";
const ALL = { provencale: ["enduit"], village: ["enduit", "bois"], ancien: ["enduit", "pierre"], recent: ["enduit"] };
const PORT_LOUIS = [57.5, -20.16], PORTO = [-8.61, 41.15], PARIS = [2.35, 48.85];
describe("motifs des matières calculées", () => {
    it("le bruit se raccorde au bord opposé, reste entre 0 et 1, et change avec la graine", () => {
        expect(noise(0, 0.3, 8, 5)).toBeCloseTo(noise(1, 0.3, 8, 5)); expect(noise(0.4, 0, 8, 5)).toBeCloseTo(noise(0.4, 1, 8, 5));
        const values = Array.from({ length: 50 }, (_, i) => noise(i / 50, (i * 7 % 50) / 50, 8, 5));
        expect(Math.min(...values)).toBeGreaterThanOrEqual(0); expect(Math.max(...values)).toBeLessThanOrEqual(1);
        expect(noise(0.37, 0.61, 8, 5)).not.toBeCloseTo(noise(0.37, 0.61, 8, 6));
    });
    it("chaque motif se répète sans couture : le bord gauche continue le bord droit, le haut continue le bas", () => {
        for (const kind of PATTERNS)
            for (const t of [0.13, 0.52, 0.81]) {
                expect(sample(kind, 0.0001, t, 3).light).toBeCloseTo(sample(kind, 0.9999, t, 3).light, 1);
                expect(sample(kind, t, 0.0001, 3).light).toBeCloseTo(sample(kind, t, 0.9999, 3).light, 1);
            }
    });
    it("brique et pierre : des joints creux et plus clairs ; la pierre a moins de joints que la brique ; le bois, des fentes sombres", () => {
        const share = (kind, test) => { const p = patternOf(kind, 64); return p.height.filter(test).length / p.height.length; };
        const joints = (kind) => share(kind, (h) => h < 0.05);
        expect(joints("brique")).toBeGreaterThan(0.08); expect(joints("pierre")).toBeGreaterThan(0.01); expect(joints("pierre")).toBeLessThan(joints("brique"));
        expect(joints("enduit")).toBeLessThan(0.01);   // un enduit n'a pas de joints, à peine des creux
        const brick = patternOf("brique", 64), inJoint = brick.height.findIndex((h) => h < 0.01), inBrick = brick.height.findIndex((h) => h > 0.85);
        expect(brick.light[inJoint]).toBeGreaterThan(brick.light[inBrick]);
        expect(sample("bois", 0, 0.3, 0).light).toBeLessThan(0.55); expect(sample("bois", 1 / 12, 0.3, 0).light).toBeGreaterThan(0.7);   // fente, cœur de planche
    });
    it("couleur : du gris opaque, et sa clarté moyenne ; normale : plate sur un relief plat, penchée sur un joint", () => {
        const { pixels, mean } = albedoPixels({ size: 2, light: Float32Array.of(0, 1, 0.5, 2) });
        expect(Array.from(pixels)).toEqual([0, 0, 0, 255, 255, 255, 255, 255, 128, 128, 128, 255, 255, 255, 255, 255]); expect(mean).toBe(160);
        expect(Array.from(normalPixels({ size: 2, height: new Float32Array(4).fill(0.5) }, 4).slice(0, 4))).toEqual([128, 128, 255, 255]);
        const step = normalPixels({ size: 4, height: Float32Array.from({ length: 16 }, (_, i) => (i % 4 < 2 ? 0 : 1)) }, 4);
        expect(step[0]).not.toBe(128); expect(step[1]).toBe(128);
    });
});
describe("matières calculées par recette", () => {
    it("la recette `matieres` : les quatre familles, des matières connues, trois au plus ; sinon refusée, et la recette des bâtiments avec elle", () => {
        expect(readMatieres(ALL)).toEqual(ALL);
        for (const bad of [null, [], "enduit", { ...ALL, recent: [] }, { ...ALL, recent: ["marbre"] }, { ...ALL, jardin: ["enduit"] }, { provencale: ["enduit"] },
            { ...ALL, recent: ["brique"] }])
            expect(readMatieres(bad)).toBe(undefined);
        expect(readBuildings({ matieres: ALL }).matieres).toEqual(ALL); expect(readBuildings({ matieres: { recent: ["enduit"] } })).toBe(undefined);
        expect(readBuildings({}).matieres.recent).toEqual(["enduit"]);
    });
    it("la bibliothèque : une matière par nom cité, ses images calculées, teinte de la palette, couleur moyenne pour juste teinter", () => {
        const { library, pixels } = recipeLibrary(ALL, [0xece3cc, 0x8c3226]);
        expect(library.materials.map((m) => m.id)).toEqual(["enduit", "bois", "pierre"]);
        expect(library.families).toEqual(ALL); expect(library.textureSizePx).toBe(RECIPE_TEXTURE_PX); expect(library.itinerary).toBe("recette");
        for (const m of library.materials) {
            expect(m.sizeM).toBe(RECIPE_MATERIALS[m.id].sizeM); expect(m.tints).toEqual([0xece3cc, 0x8c3226]);
            expect(pixels.get(m.albedo)).toHaveLength(RECIPE_TEXTURE_PX ** 2 * 4); expect(pixels.get(m.normal)).toHaveLength(RECIPE_TEXTURE_PX ** 2 * 4);
            expect(m.colour & 0xff).toBe(m.colour >> 16); expect(m.colour & 0xff).toBeGreaterThan(150);   // un gris clair
        }
        const pick = pickMaterial({ id: 7, footprint: [{ x: 0, z: 0 }] }, { family: "ancien" }, library);
        expect(["enduit", "pierre"]).toContain(pick.material.id);   // les placages tirent dans la recette comme dans les photos
        expect(Object.keys(RECIPE_MATERIALS).sort()).toEqual([...PATTERNS].sort()); expect(MATERIAL_FAMILIES).toHaveLength(4);
    });
    it("les textures : répétées sur le mur, lissées, couleur en sRGB, créées une seule fois par image", () => {
        const m = recipeMaterials(ALL, [0xffffff], "essai"), enduit = m.library.materials[0];
        const colour = m.texture(enduit.albedo, true), normal = m.texture(enduit.normal, false);
        expect(m.texture(enduit.albedo, true)).toBe(colour); expect(m.library.itinerary).toBe("essai");
        expect([colour.wrapS, colour.wrapT]).toEqual([RepeatWrapping, RepeatWrapping]); expect(colour.minFilter).toBe(LinearMipmapLinearFilter);
        expect(colour.colorSpace).toBe(SRGBColorSpace); expect(normal.colorSpace).not.toBe(SRGBColorSpace);
        expect(colour.image.width).toBe(RECIPE_TEXTURE_PX); expect(colour.version).toBeGreaterThan(0);
    });
    it("par région : chaque région a ses matières calculées ; la brique garde ses teintes de terre cuite", () => {
        expect(buildingsAt(PORT_LOUIS).matieres.village).toContain("bois"); expect(buildingsAt(PORTO).matieres.ancien).toContain("pierre");
        const pl = wallMaterialsAt(PORT_LOUIS, [0xece3cc]);
        expect(pl.library.itinerary).toBe("ocean-indien"); expect(pl.library.materials.map((m) => m.id)).toEqual(["enduit", "bois", "pierre"]);
        expect(wallMaterialsAt(PORTO, [0xece3cc]).library.itinerary).toBe("portugal");
        const paris = wallMaterialsAt(PARIS, [0xece3cc]).library, brick = paris.materials.find((m) => m.id === "brique");
        expect(paris.itinerary).toBe("france-nord"); expect(paris.families.ancien).toContain("brique");
        expect(brick.tints).toEqual(RECIPE_MATERIALS.brique.tints); expect(paris.materials.find((m) => m.id === "enduit").tints).toEqual([0xece3cc]);
        const raw = (file) => JSON.parse(readFileSync(new URL(`../../../ville/assets/${file}`, import.meta.url), "utf8")).regions;
        for (const r of Object.values({ ...raw("recette-regions.json"), ...raw("recette-regions-suite.json") })) expect(readMatieres(r.batiments.value.matieres)).toBeDefined();   // écrites pour chaque région
    });
});
