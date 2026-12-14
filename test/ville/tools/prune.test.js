import { describe, expect, it } from "../../helpers/vitest.js";
import { KEEP_M, coversRoute, pruneText, visibleFrom } from "../../../tools/ville/prune.ts";
const loop = [[10, 50], [10.01, 50], [10.01, 50]];
/** Un point à `m` mètres au nord du tracé. */
const north = (m) => [10.005, 50 + m / 111_195];
const at = (kind, m, more = {}) => ({ properties: { kind, ...more }, geometry: { type: "Point", coordinates: north(m) } });
describe("extrait allégé à ce qui se voit du parcours (gen-12)", () => {
    it("APP-003: garde le proche, écarte le lointain, selon la sorte", () => {
        for (const [kind, reach] of Object.entries(KEEP_M))
            expect(visibleFrom([at(kind, reach - 10), at(kind, reach + 10)], loop)).toHaveLength(1);
        expect(visibleFrom([at("water", 5000), at("pier", 5000)], loop)).toHaveLength(2);
    });
    it("APP-003: une tour se voit de loin ; une longue voie reste si une de ses extrémités est proche", () => {
        expect(visibleFrom([at("building", 1500, { heightM: 100 }), at("building", 1500, { heightM: 10 })], loop)).toHaveLength(1);
        const road = { properties: { kind: "highway" }, geometry: { type: "LineString", coordinates: [north(3000), north(20)] } };
        const block = { properties: { kind: "building", heightM: 7 }, geometry: { type: "Polygon", coordinates: [[north(900), north(910), north(905), north(900)]] } };
        expect(visibleFrom([road, block], loop)).toEqual([road]);
    });
    it("le fichier garde sa forme et son attribution", () => {
        const text = pruneText(JSON.stringify({ type: "FeatureCollection", attribution: "© OSM", features: [at("bench", 10), at("bench", 900)] }), loop);
        expect(JSON.parse(text)).toMatchObject({ type: "FeatureCollection", attribution: "© OSM" });
        expect(JSON.parse(text).features).toHaveLength(1);
        expect(text.split("\n")).toHaveLength(4);
    });
    it("une eau qui recouvre le parcours (lagune coupée à l'emprise) est écartée ; un bassin à côté, ou percé d'une île sous le parcours, reste", () => {
        const loop = [[10, 50], [10.001, 50], [10.002, 50]];
        const square = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
        const water = (rings) => ({ properties: { kind: "water" }, geometry: { type: "Polygon", coordinates: rings } });
        const lagoon = water([square(9.99, 49.99, 10.01, 50.01)]), pond = water([square(10.0005, 50.0001, 10.0008, 50.0003)]);
        const island = water([square(9.99, 49.99, 10.01, 50.01), square(9.995, 49.995, 10.005, 50.005)]);
        expect(visibleFrom([lagoon, pond, island], loop)).toEqual([pond, island]);
        expect(coversRoute(lagoon.geometry.coordinates, loop)).toBe(true);
    });
});
