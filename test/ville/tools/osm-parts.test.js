import { describe, expect, it } from "../../helpers/vitest.js";
import { toGeoJsonText } from "../../../tools/ville/extract-souq.ts";
import { partBaseM } from "../../../tools/ville/osm-parts.ts";
const square = (lon, lat, d = 0.0002) => [[0, 0], [d, 0], [d, d], [0, d], [0, 0]].map(([x, y]) => ({ lon: lon + x, lat: lat + y }));
const read = (elements) => JSON.parse(toGeoJsonText({ elements })).features;
const way = (id, tags, geometry) => ({ type: "way", id, tags, geometry });
describe("parties de bâtiment (gratte-ciel en gradins, flèches)", () => {
    it("une partie est posée à sa hauteur de départ ; le contour qui la contient n'est plus dessiné, un autre bâtiment reste", () => {
        const features = read([
            way(1, { building: "yes", height: "300" }, square(51.5, 25.3, 0.001)),
            way(2, { "building:part": "yes", height: "120" }, square(51.50002, 25.30002, 0.00095)),   // couvre 90 % du contour
            way(3, { "building:part": "yes", height: "300", min_height: "120" }, square(51.5003, 25.3003, 0.0001)),
            way(4, { building: "yes", height: "20" }, square(51.51, 25.31)),
        ]);
        expect(features.map((f) => [f.id, f.properties.minHeightM])).toEqual([[2, 0], [3, 120], [4, undefined]]);
    });
    it("une partie sans volume, sans anneau, ou notée « no » n'est pas gardée ; sans partie, tous les contours restent", () => {
        expect(read([
            way(1, { "building:part": "yes", height: "50", min_height: "60" }, square(51.5, 25.3)),
            way(2, { "building:part": "yes", height: "50" }, square(51.5, 25.3).slice(0, 3)),
            way(3, { "building:part": "no" }, square(51.5, 25.3)),
            way(4, { building: "yes" }, square(51.52, 25.32)),
        ]).map((f) => f.id)).toEqual([4]);
    });
    it("hauteur de départ : min_height, sinon les niveaux sautés, sinon le sol", () => {
        expect(partBaseM({ min_height: "42.5" }, 3)).toBe(42.5);
        expect(partBaseM({ "building:min_level": "10" }, 3)).toBe(30);
        expect(partBaseM({ min_height: "x" }, 3)).toBe(0);
    });
    it("des parties qui couvrent peu le contour (un passage couvert seul) : le bâtiment reste entier, ses parties sont écartées", () => {
        const features = read([
            way(1, { building: "yes", height: "15" }, square(51.5, 25.3, 0.001)),
            way(2, { "building:part": "yes", height: "15", min_height: "3" }, square(51.5002, 25.3002, 0.0002)),
        ]);
        expect(features.map((f) => f.id)).toEqual([1]);
    });
});
