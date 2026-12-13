import { describe, expect, it } from "../../helpers/vitest.js";
import { landmarkName, landmarkOf, worshipOf } from "../../../tools/ville/osm-landmarks.ts";
import { toGeoJsonText } from "../../../tools/ville/extract-souq.ts";
const square = (lon, lat, d = 0.0002) => [[0, 0], [d, 0], [d, d], [0, d], [0, 0]].map(([x, y]) => ({ lon: lon + x, lat: lat + y }));
const read = (elements) => JSON.parse(toGeoJsonText({ elements })).features;
const way = (id, tags, geometry) => ({ type: "way", id, tags, geometry });
const node = (id, tags, lon, lat) => ({ type: "node", id, tags, lon, lat });
describe("repères lus d'OpenStreetMap (gen-09)", () => {
    it("APP-008: la balise décide du repère, jamais un nom ni un identifiant", () => {
        const cases = [
            [{ building: "mosque" }, "mosquee"], [{ amenity: "place_of_worship", religion: "christian" }, "eglise"], [{ building: "Temple" }, "temple"],
            [{ man_made: "tower", "tower:type": "minaret", building: "yes" }, "minaret"], [{ man_made: "minaret" }, "minaret"], [{ man_made: "campanile" }, "clocher"],
            [{ man_made: "tower", "tower:type": "defensive" }, "tour-fort"], [{ man_made: "tower", "tower:construction": "lattice" }, "treillis"],
            [{ man_made: "mast", "tower:type": "communication" }, "treillis"], [{ man_made: "communications_tower" }, "treillis"], [{ man_made: "mast", "tower:type": "lighting" }, undefined],
            [{ man_made: "tower", building: "church" }, "eglise"], [{ man_made: "obelisk" }, "obelisque"], [{ memorial: "obelisk" }, "obelisque"], [{ amenity: "fountain" }, "fontaine"],
            [{ building: "yes", historic: "fort" }, "fort"], [{ building: "yes", historic: "castle" }, "fort"], [{ historic: "fort" }, undefined], [{ building: "castle" }, "fort"], [{ building: "castle", castle_type: "palace" }, undefined], [{ building: "yes", historic: "castle", tourism: "museum" }, undefined],
            [{ building: "yes" }, undefined], [{ amenity: "place_of_worship" }, undefined], [{ building: "tower" }, undefined],
        ];
        for (const [tags, kind] of cases)
            expect(landmarkOf(tags)).toBe(kind);
        expect(worshipOf({ religion: "hindu" })).toBeUndefined();
        expect([{ "name:fr": "Fort" , name: "x" }, { "name:en": "Fort" }, { name: "قلعة" }, {}].map(landmarkName)).toEqual(["Fort", "Fort", "قلعة", undefined]);
    });
    it("APP-008: un bâtiment repère garde sa sorte, son nom et une hauteur de tour, pas les autres bâtiments", () => {
        const [minaret, mosque, house, temple] = read([
            way(1, { building: "yes", man_made: "tower", "tower:type": "minaret" }, square(51.53, 25.285)),
            way(2, { building: "mosque", "name:en": "Masjid", height: "9" }, square(51.531, 25.285)),
            way(3, { building: "house", name: "Chez moi" }, square(51.532, 25.285)),
            way(4, { building: "temple" }, square(51.533, 25.285)),
        ]).map((f) => f.properties);
        expect(minaret).toEqual({ kind: "building", heightM: 25, building: "yes", landmark: "minaret" });
        expect(mosque).toEqual({ kind: "building", heightM: 9, building: "mosque", landmark: "mosquee", name: "Masjid" });
        expect(house).toEqual({ kind: "building", heightM: 7, building: "house" });
        expect(temple.heightM).toBe(7);
    });
    it("APP-008: un lieu de culte noté en point marque le bâtiment qui le contient ; seul un temple sans bâtiment reste à part", () => {
        const hindu = { amenity: "place_of_worship", religion: "hindu" };
        const features = read([
            way(1, { building: "yes" }, square(51.53, 25.285)), way(2, { building: "mosque" }, square(51.532, 25.285)),
            node(3, { ...hindu, name: "Mandir" }, 51.5301, 25.2851), node(4, hindu, 51.5321, 25.2851),
            node(5, { ...hindu, building: "temple" }, 51.535, 25.285), node(6, { ...hindu, religion: "muslim" }, 51.536, 25.285),
            way(7, hindu, square(51.537, 25.286)), way(8, hindu, square(51.537, 25.286).slice(0, 2)), { type: "relation", id: 9, tags: hindu },
        ]);
        expect(features.map((f) => [f.id, f.properties.kind, f.properties.landmark, f.properties.name])).toEqual([
            [1, "building", "temple", "Mandir"], [2, "building", "mosquee", undefined], [5, "landmark", "temple", undefined], [7, "landmark", "temple", undefined],
        ]);
        expect(features[3].geometry.coordinates).toEqual([51.5371, 25.2861]);
    });
    it("APP-008: une fontaine ou un mât devient un repère posé en un point, large comme son contour", () => {
        const features = read([
            node(1, { amenity: "fountain", name: "Hazari" }, 51.53, 25.285), node(2, { man_made: "mast", "tower:type": "communication", height: "62" }, 51.531, 25.285),
            way(3, { amenity: "fountain" }, square(51.532, 25.285)), way(4, { man_made: "obelisk" }, square(51.533, 25.285).slice(0, 2)), way(5, { man_made: "obelisk" }, square(51.533, 25.285, 0.01)),
        ]);
        expect(features.filter((f) => f.properties.kind === "landmark").map((f) => [f.id, f.properties.landmark, f.properties.heightM, f.properties.radiusM])).toEqual([
            [1, "fontaine", 1, 1.5], [2, "treillis", 62, 1.5], [3, "fontaine", 1, 8], [5, "obelisque", 15, 8],
        ]);
        expect(features[0].properties.name).toBe("Hazari");
    });
    it("APP-003: un bâtiment en relation est lu, un par contour, le premier avec ses cours", () => {
        const line = (id, role, points) => ({ type: "way", role, ref: id, geometry: points });
        const outer = square(51.53, 25.285);
        const features = read([
            { type: "relation", id: 7, tags: { building: "yes", historic: "fort", "building:levels": "4" }, members: [
                line(1, "outer", outer.slice(0, 3)), line(2, "outer", outer.slice(2)), line(3, "inner", square(51.53005, 25.28505, 0.0001)),
                line(4, "outer", square(51.532, 25.285)), { type: "node", role: "entrance" },
            ] },
            { type: "relation", id: 8, tags: { amenity: "marketplace" } }, { type: "relation", id: 9, tags: { building: "yes" } }, { type: "relation", id: 10 },
        ]);
        expect(features.map((f) => [f.id, f.properties.landmark, f.properties.heightM, f.geometry.coordinates.length])).toEqual([[7000, "fort", 12, 2], [7001, "fort", 12, 1]]);
    });
});
