import { describe, expect, it } from "../../helpers/vitest.js";
import { buildQuery, toGeoJsonText } from "../../../tools/ville/extract-souq.ts";
import { WATER_QUERY, waterFeatures } from "../../../tools/ville/osm-water.ts";
const BOX = { south: 0, west: 0, north: 10, east: 10 };
const geometry = (points) => points.map(([lon, lat]) => ({ lon, lat }));
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: geometry(points) });
const square = (x, y, d) => [[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]];
describe("eau lue d'OpenStreetMap (gen-10)", () => {
    it("APP-003: la requête demande la côte, l'eau, les fontaines et les jetées", () => {
        for (const part of WATER_QUERY)
            expect(buildQuery()).toContain(`${part}(25.284,`);
    });
    it("APP-003: mer, bassins et jetées, découpés à l'emprise ; l'eau couverte ou intermittente est écartée", () => {
        const found = waterFeatures([
            way(1, { natural: "coastline" }, [[-1, 5], [11, 5]]),
            way(2, { natural: "water" }, square(1, 6, 1)),
            way(3, { amenity: "fountain" }, square(3, 6, 1)),
            way(4, { natural: "water", intermittent: "yes" }, square(5, 6, 1)),
            way(5, { natural: "water", tunnel: "yes" }, square(5, 6, 1)),
            way(6, { natural: "water", covered: "yes" }, square(5, 6, 1)),
            way(7, { man_made: "pier" }, [[5, 5], [5, 3]]),
            way(8, { man_made: "breakwater" }, square(7, 3, 1)),
            way(9, { natural: "water" }, square(20, 20, 1)),
            way(10, { natural: "water" }, [[1, 1], [2, 2]]),
            { type: "way", id: 11, tags: { man_made: "pier" } }, { type: "node", id: 12 },
        ], BOX);
        expect(found.map((f) => [f.id, f.properties.water ?? f.properties.kind, f.geometry.type])).toEqual([
            [1, "mer", "Polygon"], [2, "bassin", "Polygon"], [3, "bassin", "Polygon"], [7, "pier", "LineString"], [8, "pier", "Polygon"],
        ]);
    });
    it("APP-003: une rivière en relation garde ses îles, et un second contour est une nappe à part", () => {
        const member = (role, points) => ({ type: "way", role, geometry: geometry(points) });
        const [river, pond] = waterFeatures([{ type: "relation", id: 4, tags: { natural: "water" }, members: [
            member("outer", square(-2, 2, 6)), member("inner", square(1, 3, 1)), member("inner", square(-1.5, 3, 1)), member("outer", square(7, 7, 1)),
        ] }], BOX);
        expect([river.id, river.geometry.coordinates.length, pond.id, pond.geometry.coordinates.length]).toEqual([4000, 2, 4001, 1]);
    });
    it("APP-003: les plages entrent dans l'extrait avec les surfaces", () => {
        const text = toGeoJsonText({ elements: [way(1, { natural: "beach" }, square(1, 1, 1))] }, BOX);
        expect(JSON.parse(text).features[0].properties).toEqual({ kind: "area", area: "beach" });
    });
});
