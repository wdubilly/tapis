import { describe, expect, it } from "../../helpers/vitest.js";
import { NEAR_BUILDING_M, buildingCorners, nearBuildings } from "../../../tools/ville/photo-near.ts";

const square = [[10, 50], [10.0001, 50], [10.0001, 50.0001], [10, 50]];
const extract = { features: [
    { properties: { kind: "building" }, geometry: { type: "Polygon", coordinates: [square] } },
    { properties: { kind: "building" }, geometry: { type: "MultiPolygon", coordinates: [[square.map(([x, y]) => [x + 1, y])]] } },
    { properties: { kind: "building" }, geometry: { type: "Point", coordinates: [10, 50] } },
    { properties: { kind: "highway" }, geometry: { type: "LineString", coordinates: square } },
] };
const photo = (id, lon, lat) => ({ id, lon, lat, distanceM: 1 });
describe("photos de rue près des bâtiments (gen-15)", () => {
    it("les sommets des bâtiments, polygones et multipolygones ; ni les points ni les voies", () => {
        expect(buildingCorners(extract)).toHaveLength(8);
    });
    it("garde les photos près d'un bâtiment, écarte les autres et le dit ; sans écart, la recherche est rendue telle quelle", () => {
        const search = { photos: [photo("près", 10.0002, 50), photo("loin", 10.01, 50)], radiusM: 30, notes: ["n"] };
        const near = nearBuildings(search, extract);
        expect(near.photos.map((p) => p.id)).toEqual(["près"]);
        expect(near.notes).toEqual(["n", `1 photo(s) écartée(s) : à plus de ${String(NEAR_BUILDING_M)} m de tout bâtiment (sentier, campagne)`]);
        const kept = { ...search, photos: [search.photos[0]] };
        expect(nearBuildings(kept, extract)).toBe(kept);
    });
});
