import { readFileSync } from "node:fs";
import { pointAt } from "../../../ville/js/route/path.js";
import { describe, expect, it } from "../../helpers/vitest.js";
import { OSM_ATTRIBUTION } from "../../../ville/js/city/licence.js";
import { cityFor, CATALOG, loadCity } from "../../../ville/js/city/cities.js";
// les villes sont chargées à la demande : toutes ici, avant les tests
await Promise.all(CATALOG.map((e) => loadCity(e.itinerary)));
import { lampYaw, loadSouq, treeGroup } from "../../../ville/js/city/souq-data.js";
const read = (name) => JSON.parse(readFileSync(new URL(`../../../ville/data/${name}`, import.meta.url), "utf8"));
const extractFile = read("souq-waqif.json");
const loopFile = read("souq-waqif-boucle.json");
const palette = { ground: 1, road: 2, buildings: [3] };
describe("données du souk", () => {
    it("APP-003: les bâtiments sont ceux de l'extrait OpenStreetMap versionné", () => {
        const inFile = extractFile.features.filter((f) => f.properties.kind === "building");
        const { buildings } = cityFor("doha-souq-waqif");
        expect(inFile.length).toBeGreaterThan(100);
        expect(buildings).toHaveLength(inFile.length);
        expect(buildings.every((b) => b.footprint.length >= 4 && b.heightM > 0)).toBe(true);
    });
    it("APP-003: les voies sont celles de l'extrait OpenStreetMap versionné, avec leur classe", () => {
        const inFile = extractFile.features.filter((f) => f.properties.kind === "highway");
        const { roads } = cityFor("doha-souq-waqif");
        expect(inFile.length).toBeGreaterThan(100);
        expect(roads).toHaveLength(inFile.length);
        expect(roads.every((r) => r.highway.length > 0 && r.points.length >= 2)).toBe(true);
    });
    it("APP-003: l'extrait porte la mention d'attribution de la licence ODbL", () => {
        expect(extractFile.attribution).toContain(OSM_ATTRIBUTION);
        expect(OSM_ATTRIBUTION).toBe("© contributeurs OpenStreetMap");
    });
    it("APP-002: la boucle du souk fait environ 1,5 km et revient à son départ", () => {
        const { route } = cityFor("doha-souq-waqif");
        expect(route.lengthM).toBeGreaterThan(1200);
        expect(route.lengthM).toBeLessThan(1800);
        const last = route.points[route.points.length - 1];
        // Départ sur le trottoir, à quelques mètres de l'axe relevé ; l'arrivée retombe sur le départ.
        expect(last).toEqual(route.points[0]);
        expect(Math.hypot(last.x, last.z)).toBeLessThan(8);
        const coordinates = loopFile.geometry.coordinates;
        expect(coordinates[0]).toEqual(coordinates[coordinates.length - 1]);
    });
    it("APP-002: le tracé suit les voies de l'extrait : chaque point est un sommet d'une voie OpenStreetMap", () => {
        const vertices = new Set(extractFile.features
            .filter((f) => f.properties.kind === "highway")
            .flatMap((f) => f.geometry.coordinates.map((p) => p.join(","))));
        const missing = loopFile.geometry.coordinates.filter((p) => !vertices.has(p.join(",")));
        expect(missing).toEqual([]);
    });
    it("APP-003: les extraits versionnés portent les arbres, et les bâtiments leurs balises lisibles", () => {
        const { props } = cityFor("doha-souq-waqif");
        expect(props.filter((q) => q.kind === "tree").length).toBeGreaterThan(50);
        expect(props.some((q) => q.kind === "bench")).toBe(true);
        expect(cityFor("pune-vieille-ville").buildings.some((b) => b.wall !== undefined)).toBe(true);
    });
    it("APP-003: teinte un bâtiment de sa couleur ou de son matériau, son toit à part, et lit arbres et mobilier", () => {
        const ring = [[[51.5, 25.3], [51.501, 25.3], [51.501, 25.301], [51.5, 25.3]]];
        const feature = (properties) => ({ properties: { kind: "building", heightM: 5, ...properties }, geometry: { coordinates: ring } });
        const point = (kind, c) => ({ properties: { kind }, geometry: { coordinates: c } });
        const souq = loadSouq({
            features: [
                feature({ colour: "#102030", roofColour: "#ff8000", material: "brick" }),
                feature({ material: "brick" }),
                feature({ material: "papier", colour: "?", minHeightM: 30 }),
                point("tree", [51.5, 25.3]),
                point("lamp", [51.5, 25.301]),
                point("bench", [51.501, 25.3]),
            ],
        }, { properties: { profile: { stepM: 10, grades: [1] } }, geometry: { coordinates: [[51.5, 25.3], [51.5, 25.301]] } }, palette);
        expect(souq.profile).toEqual({ stepM: 10, grades: [1] });   // la pente du parcours, lue du tracé
        expect(souq.buildings.map((b) => [b.wall, b.roof])).toEqual([[0x102030, 0xff8000], [0xa4513b, undefined], [undefined, undefined]]);
        expect(souq.buildings.map((b) => b.baseM)).toEqual([undefined, undefined, 30]);
        expect(souq.props.map((q) => q.kind)).toEqual(["tree", "lamp", "bench"]);
        expect(souq.props[1]?.at.z).toBeCloseTo(-111.2, 0);
        // Tout ce que l'extrait donne est marqué comme venant d'OpenStreetMap (APP-013).
        expect(souq.props.map((q) => q.source)).toEqual(["osm", "osm", "osm"]);
    });
    it("APP-013: garde l'identifiant OpenStreetMap de la voie, graine des lampadaires produits", () => {
        const road = (id) => ({ ...(id === undefined ? {} : { id }), properties: { kind: "highway", highway: "residential" }, geometry: { coordinates: [[51.5, 25.3], [51.5, 25.301]] } });
        const souq = loadSouq({ features: [road(42), road()] }, { geometry: { coordinates: [[51.5, 25.3], [51.5, 25.301]] } }, palette);
        expect(souq.roads.map((r) => r.id)).toEqual([42, undefined]);
    });
    it("lit n'importe quel couple extrait / boucle", () => {
        const souq = loadSouq({
            features: [
                {
                    properties: { kind: "highway", highway: "primary" },
                    geometry: {
                        coordinates: [
                            [51.5, 25.3],
                            [51.5, 25.301],
                        ],
                    },
                },
                {
                    properties: { kind: "building", heightM: 9 },
                    geometry: {
                        coordinates: [
                            [
                                [51.5, 25.3],
                                [51.501, 25.3],
                                [51.501, 25.301],
                                [51.5, 25.3],
                            ],
                        ],
                    },
                },
            ],
        }, {
            geometry: {
                coordinates: [
                    [51.5, 25.3],
                    [51.5, 25.301],
                ],
            },
        }, palette);
        expect(souq.buildings).toHaveLength(1);
        expect(souq.palette).toBe(palette);
        expect(souq.roads).toHaveLength(1);
        expect(souq.roads[0]?.highway).toBe("primary");
        expect(souq.roads[0]?.points[1]?.z).toBeCloseTo(-111.2, 0);
        expect(souq.buildings[0]?.heightM).toBe(9);
        // Sur le trottoir de droite (on roule à droite au Qatar) : 4,5 m de demi-chaussée et 1,2 m jusqu'à l'axe du trottoir ;
        // au départ, l'angle du bâtiment bloque ce trottoir : on prend celui d'en face, puis on traverse droit (jamais en biais).
        const along = Array.from({ length: Math.floor(souq.route.lengthM / 2) }, (_, i) => pointAt(souq.route, 2 * i));
        expect(along.filter((p) => Math.abs(p.x - 5.7) < 0.01).length).toBeGreaterThan(along.length / 2);
        expect(souq.route.points[0].x).toBeCloseTo(-5.7);
        expect(along.slice(0, 6).some((p) => Math.abs(p.x) < 0.05)).toBe(true);
        expect(souq.route.lengthM).toBeGreaterThan(108);
    });
    it("APP-003: APP-014: lit les surfaces vertes, les haies, les noms, les trottoirs, les passages piétons, les sens uniques, les voies et les toits à deux pans", () => {
        const at = (x, z) => [51.5 + x, 25.3 + z];
        const ring = [at(0, 0), at(0.001, 0), at(0.001, 0.001), at(0, 0)];
        const souq = loadSouq({
            features: [
                { properties: { kind: "area", area: "park" }, geometry: { coordinates: [ring] } },
                { properties: { kind: "hedge" }, geometry: { coordinates: [at(0, 0), at(0, 0.001)] } },
                { properties: { kind: "highway", highway: "residential", name: "Rue A", sidewalk: "left", oneway: "backward", lanes: 2, surface: "pave" }, geometry: { coordinates: [at(0, 0), at(0, 0.001)] } },
                { properties: { kind: "highway", highway: "footway", footway: "crossing" }, geometry: { coordinates: [at(0, 0), at(0, 0.001)] } },
                { properties: { kind: "building", heightM: 8, roofShape: "gabled" }, geometry: { coordinates: [ring] } },
                { properties: { kind: "building", heightM: 8, roofShape: "dome" }, geometry: { coordinates: [ring] } },
            ],
        }, { geometry: { coordinates: [at(0, 0), at(0, 0.001)] } }, palette);
        expect(souq.areas).toHaveLength(1);
        expect(souq.areas[0]?.kind).toBe("park");
        expect(souq.areas[0]?.ring).toHaveLength(4);
        expect(souq.hedges[0]?.points).toHaveLength(2);
        expect(souq.roads[0]).toMatchObject({ name: "Rue A", sidewalk: "left", oneway: "backward", lanes: 2, surface: "pave" });
        expect(souq.roads[1]?.footway).toBe("crossing");
        expect(souq.roads[1]?.oneway).toBeUndefined();
        expect(souq.roads[1]?.lanes).toBeUndefined();
        expect(souq.roads[1]?.surface).toBeUndefined();
        expect(souq.roads[1]?.name).toBeUndefined();
        expect(souq.buildings.map((b) => b.roofShape)).toEqual(["gabled", undefined]);
    });
    it.each(["doha-souq-waqif", "pune-vieille-ville", "doha-corniche", "pune-fc-road"])("APP-003: l'extrait de %s porte les balises du rendu riche", (id) => {
        const { areas, roads } = cityFor(id);
        expect(areas.length).toBeGreaterThan(0);
        expect(roads.filter((r) => r.name !== undefined).length).toBeGreaterThan(10);
        expect(roads.some((r) => r.footway === "crossing")).toBe(true);
    });
    it("APP-008: chaque bâtiment garde son identifiant OSM, sa balise building et ses étages quand l'extrait les porte", () => {
        const extract = {
            features: [
                { id: 77, properties: { kind: "building", heightM: 9, building: "house", levels: 3, usage: "shop" }, geometry: { coordinates: [[[0, 0], [0.0001, 0], [0.0001, 0.0001], [0, 0]]] } },
                { properties: { kind: "building", heightM: 7 }, geometry: { coordinates: [[[0, 0], [0.0001, 0], [0.0001, 0.0001], [0, 0]]] } },
            ],
        };
        const { buildings } = loadSouq(extract, { geometry: { coordinates: [[0, 0], [0, 0.001]] } }, palette);
        expect(buildings[0]).toMatchObject({ id: 77, kind: "house", levels: 3, usage: "shop", heightM: 9 });
        expect(buildings[1]).not.toHaveProperty("id");
        expect(buildings[1]).not.toHaveProperty("kind");
        expect(buildings[1]).not.toHaveProperty("levels");
        expect(buildings[1]).not.toHaveProperty("usage");
    });
    it("APP-009: le bras d'un lampadaire du relevé se tend vers la chaussée ; un arbre prend la graine de la rue qu'il borde", () => {
        const road = { highway: "residential", points: [{ x: 0, z: 0 }, { x: 0, z: -100 }] };
        // Lampadaire à l'est de la voie : son bras (axe Z du modèle tourné de `yaw`) pointe vers l'ouest.
        const { yaw } = lampYaw({ x: 4, z: -50 }, [road], ["residential"]);
        expect(Math.sin(yaw)).toBeCloseTo(-1);
        expect(lampYaw({ x: 40, z: -50 }, [road], ["residential"])).toEqual({});
        const a = treeGroup({ x: 4, z: -20 }, [road], ["residential"]);
        expect(a.group).toBeGreaterThanOrEqual(0);
        expect(treeGroup({ x: -4, z: -80 }, [road], ["residential"])).toEqual(a);
        expect(treeGroup({ x: 40, z: -80 }, [road], ["residential"])).toEqual({});
    });
});

