import { describe, expect, it } from "../../helpers/vitest.js";
import { clipLine, clipRing, inRing, isClosed, joinLines, seaPolygons } from "../../../tools/ville/osm-rings.ts";
const BOX = { south: 0, west: 0, north: 10, east: 10 };
const area = (ring) => Math.abs(ring.slice(1).reduce((s, b, i) => s + ring[i][0] * b[1] - b[0] * ring[i][1], 0) / 2);
describe("anneaux OpenStreetMap (gen-09, gen-10)", () => {
    it("met bout à bout les morceaux d'un contour, dans le sens ou à rebours selon le cas", () => {
        const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
        const [a, b, c] = [[square[0], square[1]], [square[2], square[1]], [square[2], square[3], square[0]]];
        const [ring] = joinLines([a, b, c], true);
        expect(isClosed(ring)).toBe(true);
        expect(area(ring)).toBe(1);
        expect(joinLines([a, b], false)).toHaveLength(2); // le sens compte : la côte n'est jamais retournée
        expect(joinLines([[[1, 0], [2, 0]], [[0, 0], [1, 0]], [[5, 5]]], false)).toEqual([[[0, 0], [1, 0], [2, 0]]]);
        expect(joinLines([[[1, 0], [2, 0]], [[1, 0], [0, 0]]], true)).toEqual([[[0, 0], [1, 0], [2, 0]]]);
    });
    it("découpe un anneau et une ligne à l'emprise", () => {
        expect(area(clipRing([[-5, 2], [5, 2], [5, 4], [-5, 4], [-5, 2]], BOX))).toBe(10);
        expect(clipRing([[20, 20], [21, 20], [21, 21], [20, 20]], BOX)).toEqual([]);
        expect(inRing([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])).toBe(true);
        expect(inRing([15, 5], [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])).toBe(false);
        expect(clipLine([[-5, 5], [15, 5]], BOX)).toEqual([[[0, 5], [10, 5]]]);
        expect(clipLine([[-5, 5], [5, 5], [5, 20], [8, 20], [8, 5]], BOX)).toEqual([[[0, 5], [5, 5], [5, 10]], [[8, 10], [8, 5]]]);
        expect(clipLine([[5, 5], [5, 50], [20, 50]], BOX)).toEqual([[[5, 5], [5, 10]]]);
        expect(clipLine([[5, 5], [5, 10], [5, 12]], BOX)).toEqual([[[5, 5], [5, 10]]]);
        expect(clipLine([[-1, 20], [-1, -20]], BOX)).toEqual([]);
    });
    it("APP-003: la mer est à droite du trait de côte : elle remplit l'emprise de ce côté, îles ôtées", () => {
        expect(seaPolygons([], BOX)).toEqual([]);
        // côte d'ouest en est : la mer est au sud ; l'île (sens direct) devient un trou
        const island = [[4, 1], [5, 1], [5, 2], [4, 2], [4, 1]];
        const south = seaPolygons([[[-2, 5], [5, 5]], [[5, 5], [12, 5]], island], BOX);
        expect(south).toHaveLength(1);
        expect(area(south[0][0])).toBe(50);
        expect(south[0][1]).toEqual(island);
        // à rebours : la mer est au nord, l'île du sud n'y est pas
        const north = seaPolygons([[[12, 5], [-2, 5]], island], BOX);
        expect([north.length, north[0].length, area(north[0][0])]).toEqual([1, 1, 50]);
    });
    it("APP-003: deux côtes en vis-à-vis font un bras de mer ; deux côtes opposées font deux mers", () => {
        const strait = seaPolygons([[[-2, 8], [12, 8]], [[12, 2], [-2, 2]]], BOX);
        expect([strait.length, area(strait[0][0])]).toEqual([1, 60]);
        const two = seaPolygons([[[12, 8], [-2, 8]], [[-2, 2], [12, 2]]], BOX);
        expect(two.map((s) => area(s[0])).sort((a, b) => a - b)).toEqual([20, 20]);
    });
    it("une île à cheval sur l'emprise, une côte interrompue et une côte verticale ne cassent rien", () => {
        // une presqu'île fermée qui commence dans l'emprise et en sort : raccordée à son début
        const sea = seaPolygons([[[5, 5], [5, 2], [12, 2], [12, 5], [5, 5]]].map((r) => [...r].reverse()), BOX);
        expect([sea.length, area(sea[0][0])]).toEqual([1, 15]);
        expect(seaPolygons([[[2, 2], [5, 5]]], BOX)).toEqual([]);
        expect(area(seaPolygons([[[5, -2], [5, 12]]], BOX)[0][0])).toBe(50);
        expect(area(seaPolygons([[[5, 12], [5, -2]]], BOX)[0][0])).toBe(50);
    });
});
