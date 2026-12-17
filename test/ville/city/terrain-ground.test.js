import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { GROUND_SIZE_M, ROCK_COLOUR, ROCK_IN_WOODS, buildGround, rockOnSlopes, slopeAt } from "../../../ville/js/city/terrain-ground.js";
import { FLAT, heightAtOf } from "../../../ville/js/city/terrain.js";
describe("le sol sur le relief (gen-16)", () => {
    it("sans relief : un plan de 3 km, à plat, d'une seule teinte", () => {
        const ground = buildGround(undefined, FLAT, 0x808080);
        expect([ground.name, ground.geometry.getAttribute("position").count, ground.material.vertexColors]).toEqual(["sol", 4, false]);
        ground.geometry.computeBoundingBox();
        expect(ground.geometry.boundingBox.max.x).toBe(GROUND_SIZE_M / 2);
    });
    it("avec relief : maillé au pas de la grille, posé sur le sol, la roche affleure sur la pente raide", () => {
        // une colline : à plat à l'ouest, pente de 60 % à l'est (hauteurs en décimètres)
        const terrain = { stepM: 100, x0: -200, z0: -200, cols: 5, rows: 5, h: Array.from({ length: 25 }, (_, k) => (k % 5 >= 3 ? ((k % 5) - 2) * 600 : 0)) };
        const heightAt = heightAtOf(terrain);
        expect(slopeAt(heightAt, 150, 0, 10)).toBeCloseTo(0.6);
        const ground = buildGround(terrain, heightAt, 0x808080);
        const position = ground.geometry.getAttribute("position"), colour = ground.geometry.getAttribute("color");
        expect(position.count).toBe(31 * 31);
        const at = (x) => { let k = 0; for (let i = 0; i < position.count; i++) if (Math.abs(position.getX(i) - x) < 1 && Math.abs(position.getZ(i)) < 60) k = i; return k; };
        expect(position.getY(at(-300))).toBeCloseTo(-0.05);
        expect(colour.getX(at(-300))).toBeCloseTo(new Color(0x808080).r);
        expect(colour.getX(at(100))).toBeCloseTo(new Color(ROCK_COLOUR).r);
        // un bois : la roche perce sur la pente raide, pas sur le plat ; une verdure vide reste vide
        const wood = new Mesh(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([-300, 0, 0, 100, 60, 0], 3)).setAttribute("color", new Float32BufferAttribute([0, 1, 0, 0, 1, 0], 3)));
        rockOnSlopes(wood, heightAt, 50);
        const tint = wood.geometry.getAttribute("color");
        expect(tint.getY(0)).toBe(1);
        expect(tint.getY(1)).toBeCloseTo(1 + (new Color(ROCK_COLOUR).g - 1) * ROCK_IN_WOODS);
        const empty = new Mesh(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([], 3)));
        expect(rockOnSlopes(empty, heightAt, 50)).toBe(empty);
    });
});
