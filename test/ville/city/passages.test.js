import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_PASSAGES, openPassages, routePassages } from "../../../ville/js/city/passages.js";
import { buildingMaterial, toonMaterial } from "../../../ville/js/city/toon.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }], false);
const square = (x, z, d) => [{ x, z }, { x: x + d, z }, { x: x + d, z: z - d }, { x, z: z - d }, { x, z }];
const shaderDouble = () => ({ uniforms: {}, vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>" });
describe("passages sous les bâtiments", () => {
    it("APP-002: un passage par traversée, en tronçons courts, débordant des murs ; un bâtiment à côté n'en ouvre aucun", () => {
        expect(routePassages([{ footprint: square(5, -20, 10) }], route)).toEqual([]);
        const [one, ...rest] = routePassages([{ footprint: square(-5, -20, 10) }], route);
        expect(rest).toEqual([]);
        expect(one.y).toBeGreaterThan(-20);
        expect(one.w).toBeLessThan(-30);
        expect(routePassages([{ footprint: square(-5, -20, 40) }], route).length).toBeGreaterThan(2);
        // le parcours commence et finit dans un bâtiment
        const all = routePassages([{ footprint: square(-80, 30, 160) }], route);
        expect([all[0].y, all.at(-1).w]).toEqual([0, -100]);
        const long = createPath([{ x: 0, z: 0 }, { x: 0, z: -2000 }], false);
        expect(routePassages([{ footprint: square(-1500, 500, 3000) }], long)).toHaveLength(MAX_PASSAGES);
    });
    it("APP-002: la cour d'un fort n'est pas un mur : seules ses deux portes s'ouvrent", () => {
        const gates = routePassages([{ footprint: square(-40, -10, 80), holes: [square(-34, -16, 68)] }], route);
        expect(gates).toHaveLength(2);
    });
    it("le shader garde ce que le matériau faisait déjà, et son programme dépend du nombre de passages", () => {
        const none = toonMaterial({});
        const key = none.customProgramCacheKey;
        expect(openPassages(none, []).customProgramCacheKey).toBe(key);
        const passages = routePassages([{ footprint: square(-5, -20, 10) }], route);
        const material = openPassages(buildingMaterial(), passages);
        const shader = shaderDouble();
        material.onBeforeCompile(shader);
        expect(shader.uniforms.passages.value).toBe(passages);
        expect(shader.fragmentShader).toContain("uniform vec4 passages[1]");
        expect(shader.fragmentShader).toContain("discard");
        expect(shader.fragmentShader).toContain("vNoWindows");
        expect(material.customProgramCacheKey()).toContain("passages 1");
    });
});
