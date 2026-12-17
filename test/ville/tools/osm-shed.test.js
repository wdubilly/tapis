import { describe, expect, it } from "../../helpers/vitest.js";
import { SHED_M, feature } from "../../../tools/ville/osm-feature.ts";
const way = (d, tags = { building: "yes" }) => ({ type: "way", id: 1, tags, geometry: [[0, 0], [d, 0], [d, d], [0, d], [0, 0]].map(([x, y]) => ({ lon: 6 + x, lat: 43 + y })) });
describe("hauteur d'un bâtiment sans balise de hauteur", () => {
    it("un abri de moins de 30 m² fait 3 m ; une maison, la hauteur de la région ; une hauteur notée l'emporte", () => {
        expect(feature(way(0.00004), 6).properties.heightM).toBe(SHED_M);   // 3 m × 4,4 m
        expect(feature(way(0.0001), 6).properties.heightM).toBe(6);
        expect(feature(way(0.00004, { building: "yes", height: "5" }), 6).properties.heightM).toBe(5);
        expect(feature(way(0.00004), 2).properties.heightM).toBe(2);
    });
});
