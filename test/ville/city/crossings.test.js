import { describe, expect, it } from "../../helpers/vitest.js";
import { CROSSING_SEARCH, crossAtZebras, nearestCrossing, sideSwitches } from "../../../ville/js/city/crossings.js";
// Un parcours vers le nord, un point tous les 2 m ; un passage piéton en travers à z = -40 (index 20).
const axis = Array.from({ length: 41 }, (_, i) => ({ x: 0, z: -2 * i }));
const zebra = { footway: "crossing", points: [{ x: -8, z: -40 }, { x: 8, z: -40 }] };
describe("traverser sur les passages piétons", () => {
    it("APP-003: un changement de trottoir se repère, même s'il passe par l'axe", () => {
        expect(sideSwitches([5, 5, -5, -5])).toEqual([{ i: 2, before: 5, after: -5 }]);
        expect(sideSwitches([5, 0, 0, -5])).toEqual([{ i: 3, before: 5, after: -5 }]);
        expect(sideSwitches([0, 5, 5, 0, 5])).toEqual([]);
    });
    it("APP-003: le passage le plus proche à portée ; sans passage, là où le côté change", () => {
        expect(nearestCrossing(axis, 12, [zebra], false)).toBe(20);
        expect(nearestCrossing(axis, 12, [], false)).toBe(12);
        expect(nearestCrossing(axis, 40 - CROSSING_SEARCH - 25, [zebra], false)).toBe(0);
        // Sur une boucle, la recherche fait le tour.
        expect(nearestCrossing(axis, 39, [{ points: [{ x: -8, z: -2 }, { x: 8, z: -2 }] }], true)).toBe(42);
    });
    it("APP-003: on reste sur son trottoir jusqu'au passage, on le traverse droit, puis on suit l'autre trottoir", () => {
        const clear = axis.map((_, i) => (i < 12 ? 5 : -5));
        const out = crossAtZebras(clear.slice(), clear, axis, [zebra], false, 3);
        expect(out.slice(9, 20).every((v) => v === 5)).toBe(true);
        expect(out[20]).toBe(0);
        expect(out.slice(21, 24).every((v) => v === -5)).toBe(true);
        // Sans passage à portée : droit, là où le côté change ; aux bouts d'un aller simple, rien ne déborde.
        const here = crossAtZebras(clear.slice(), clear, axis, [], false, 3);
        expect([here[11], here[12], here[13]]).toEqual([5, 0, -5]);
        const edge = axis.map((_, i) => (i < 1 ? 5 : -5));
        expect(crossAtZebras(edge.slice(), edge, axis, [], false, 3)[0]).toBe(5);
        // Sur une boucle, les points d'avant le changement, pris en faisant le tour, gardent l'ancien côté.
        expect(crossAtZebras(edge.slice(), edge, axis, [], true, 3)[40]).toBe(5);
    });
});
