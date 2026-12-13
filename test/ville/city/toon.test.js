import { NearestFilter } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { LIT_SHARE, NIGHT, TOON_STEPS, WINDOW_CELL_M, addWindows, buildingMaterial, toonGradient, toonMaterial } from "../../../ville/js/city/toon.js";
describe("rendu cartoon", () => {
    it("APP-003: la rampe toon a un palier par valeur, sans lissage, et elle est partagée", () => {
        const gradient = toonGradient();
        expect(gradient.image.width).toBe(TOON_STEPS.length);
        expect(gradient.magFilter).toBe(NearestFilter);
        expect(toonGradient()).toBe(gradient);
        expect(toonMaterial({ color: 0xff0000 }).gradientMap).toBe(gradient);
    });
    it("APP-003: le shader reçoit le motif de fenêtres, sans texture ni maillage en plus", () => {
        const shader = {
            vertexShader: "#include <common>\n#include <begin_vertex>",
            fragmentShader: "#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>", uniforms: {},
        };
        addWindows(shader);
        expect(shader.vertexShader).toContain("vLocalNormal = objectNormal;");
        expect(shader.fragmentShader).toContain("varying vec3 vLocalPos;");
        expect(shader.fragmentShader).toContain("diffuseColor.rgb *=");
        expect(shader.fragmentShader).toContain(`/ ${WINDOW_CELL_M.toFixed(1)}`);
        expect(shader.fragmentShader).toContain("#include <color_fragment>");
        // La nuit, une part des fenêtres brille d'elle-même, réglée par l'uniforme partagé.
        expect(shader.fragmentShader).toContain("totalEmissiveRadiance += litWindow");
        expect(shader.fragmentShader).toContain(LIT_SHARE.toFixed(2));
        expect(shader.uniforms.uNight).toBe(NIGHT);
    });
    it("APP-008: le motif de fenêtres du shader s'efface là où la géométrie dessine ses fenêtres", () => {
        const shader = { vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>", uniforms: {} };
        addWindows(shader);
        expect(shader.vertexShader).toContain("attribute float noWindows;");
        expect(shader.vertexShader).toContain("vNoWindows = noWindows;");
        expect(shader.fragmentShader).toContain("if (vNoWindows < 0.5 &&");
    });
    it("APP-003: le matériau des façades est toon, coloré par sommet, et compile avec les fenêtres", () => {
        const material = buildingMaterial();
        expect(material.vertexColors).toBe(true);
        expect(material.map).toBeNull();
        const shader = { vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>", uniforms: {} };
        material.onBeforeCompile(shader);
        expect(shader.fragmentShader).toContain("vLocalPos");
    });
});
