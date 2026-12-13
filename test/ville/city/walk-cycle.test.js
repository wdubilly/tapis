import { describe, expect, it } from "../../helpers/vitest.js";
import { STRIDE_M, addWalk, limbOf, walker } from "../../../ville/js/city/walk-cycle.js";
import { codeModels } from "../../../ville/js/city/traffic-shapes.js";
import { MAX_MODEL_TRIANGLES, readTrafficPack } from "../../../ville/js/city/traffic-pack.js";
import { bundledCatalogue, loadBundledModels } from "../../../ville/js/city/traffic-assets.js";
import { readCatalogue } from "../../../ville/js/city/traffic-catalog.js";
const size = { x: 0.66, y: 0.7, z: 0.34 };
describe("marche des piétons (gen-11)", () => {
    it("APP-014: jambes et bras opposés, buste et tête immobiles", () => {
        const [left, right] = [limbOf(-0.1, 0.05, size), limbOf(0.1, 0.05, size)];
        expect(left[0]).toBe(-right[0]);
        expect(Math.sign(limbOf(0.3, 0.2, size)[0])).toBe(-Math.sign(right[0]));
        expect(limbOf(0.05, 0.5, size)).toEqual([0, 0]);
        expect(limbOf(0.3, 0.6, size)).toEqual([0, 0]);
    });
    it("APP-014: la foulée suit la distance parcourue, pour chaque piéton du pack", async () => {
        const pack = readTrafficPack(await loadBundledModels());
        for (const name of readCatalogue(bundledCatalogue).types.pieton.modeles) {
            const model = pack.get(name);
            const { material, step } = walker(model, 2);
            const limbs = Array.from(model.geometry.getAttribute("limb").array).filter((_, i) => i % 2 === 0);
            expect(limbs.some((v) => v === 1) && limbs.some((v) => v === -1) && limbs.some((v) => v === 0)).toBe(true);
            step(1, STRIDE_M * 2.5);
            expect(model.geometry.getAttribute("stride").getX(1)).toBeCloseTo(Math.PI);
            expect(material.onBeforeCompile).toBe(addWalk);
        }
        const shader = { vertexShader: "#include <common>\n#include <begin_vertex>" };
        addWalk(shader);
        expect(shader.vertexShader).toContain("attribute float stride");
        expect(shader.vertexShader).toContain("sin(swing)");
    });
    it("APP-014: le rickshaw est un modèle comme les autres : une ligne de catalogue, un poids de région", () => {
        const catalogue = readCatalogue(bundledCatalogue);
        const models = codeModels();
        for (const name of catalogue.types.rickshaw.modeles) {
            const { size: s, triangles } = models.get(name);
            expect(s.z > s.x && s.y > 1.5 && triangles < MAX_MODEL_TRIANGLES).toBe(true);
        }
        expect(Object.entries(catalogue.regions).filter(([, r]) => r.poids.rickshaw > 0).map(([k]) => k).sort()).toEqual(["inde", "pune-vieille-ville"]);
    });
});
