import { describe, expect, it } from "../../helpers/vitest.js";
import { COBBLE_M, NO_GRAIN, SLAB_M, SURFACE_ID, addGrain, roadMaterial } from "../../../ville/js/city/road-surface.js";
import { buildRoadsGeometry } from "../../../ville/js/city/roads.js";
const shaderOf = () => ({ vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>" });
describe("grain des revêtements", () => {
    it("APP-009: le shader dessine joints de pavés et grain, sans image, d'après la position au sol", () => {
        const shader = shaderOf();
        addGrain(shader);
        expect(shader.vertexShader).toContain("attribute float surfaceKind;");
        expect(shader.fragmentShader).toContain(`vGround / ${COBBLE_M.toFixed(2)}`);
        expect(shader.fragmentShader).toContain("fwidth");
    });
    it("APP-006: le profil « performance » coupe le grain : aplat, sans appel de rendu en plus", () => {
        const shader = shaderOf();
        roadMaterial(false).onBeforeCompile(shader, undefined);
        expect(shader.fragmentShader).not.toContain(`vGround / ${COBBLE_M.toFixed(2)}`);
        // les dalles des trottoirs restent : seul repère de mouvement sur une grande place
        expect(shader.fragmentShader).toContain(`vGround / ${SLAB_M.toFixed(2)}`);
        const on = shaderOf();
        roadMaterial(true).onBeforeCompile(on, undefined);
        expect(on.fragmentShader).toContain("vGround / ");
        expect(roadMaterial(true).vertexColors).toBe(true);
    });
    it("APP-009: chaque sommet de voie porte son revêtement ; bordures, lignes et marquages restent sans grain", () => {
        const marks = { positions: [0, 0.1, 0, 1, 0.1, 0, 0, 0.1, 1], colors: [1, 1, 1, 1, 1, 1, 1, 1, 1] };
        const road = { highway: "primary", points: [{ x: 0, z: 0 }, { x: 0, z: -10 }], surface: "pave" };
        const geometry = buildRoadsGeometry([road], 0x404040, marks);
        const kinds = Array.from(geometry.getAttribute("surfaceKind").array);
        expect(kinds).toHaveLength(geometry.getAttribute("position").count);
        expect(kinds.slice(0, 6)).toEqual(Array(6).fill(SURFACE_ID.pave));
        expect(kinds.slice(6, 24)).toEqual(Array(18).fill(NO_GRAIN));
        expect(kinds.slice(24)).toEqual([NO_GRAIN, NO_GRAIN, NO_GRAIN]);
    });
});
