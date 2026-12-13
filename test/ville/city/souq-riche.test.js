import { Plane } from "three";
import { Window } from "happy-dom";
import { DirectionalLight, Group, HemisphereLight, LineSegments, Mesh } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_CITY_MESHES, createSouqScene, placeOnRoute, setCityOpacity } from "../../../ville/js/city/souq.js";
import { testMaterials } from "../doubles/material-double.js";
const route = createPath([
    { x: 0, z: 0 },
    { x: 0, z: -100 },
    { x: 100, z: -100 },
    { x: 0, z: 0 },
]);
const palette = { ground: 0x808080, road: 0x202020, buildings: [0xff0000, 0x00ff00] };
const souq = {
    origin: [51.5, 25.3],
    route,
    palette,
    roads: [
        { highway: "primary", name: "Corniche", sidewalk: "both", points: [{ x: 0, z: 0 }, { x: 0, z: -100 }] },
        { highway: "footway", footway: "crossing", points: [{ x: -4, z: -40 }, { x: 4, z: -40 }] },
    ],
    areas: [{ kind: "park", ring: [{ x: -20, z: -10 }, { x: -10, z: -10 }, { x: -10, z: -20 }, { x: -20, z: -20 }, { x: -20, z: -10 }] }],
    hedges: [{ points: [{ x: -8, z: -10 }, { x: -8, z: -30 }] }],
    props: [
        { kind: "tree", source: "osm", at: { x: 3, z: -10 } },
        { kind: "lamp", source: "osm", at: { x: -3, z: -20 } },
        { kind: "bench", source: "osm", at: { x: -3, z: -30 } },
    ],
    buildings: [
        {
            heightM: 8,
            footprint: [
                { x: 5, z: -5 },
                { x: 15, z: -5 },
                { x: 15, z: -15 },
                { x: 5, z: -5 },
            ],
        },
    ],
};
function setup(outlines) {
    const doc = withCanvasContext(new Window().document);
    return createSouqScene(doc, souq, outlines === undefined ? undefined : { outlines });
}
function materials(world) {
    const found = [];
    world.traverse((o) => {
        if (o instanceof Mesh)
            found.push(o.material);
    });
    return found;
}
// arbres posés : un maillage instancié, ou un groupe (essences de la région, gen-07) dont on additionne les instances
const instances = (o) => (o.isInstancedMesh ? o.count : o.children.reduce((sum, c) => sum + instances(c), 0));
describe("ville riche", () => {
    it("APP-003: la verdure et les noms des rues sont dans le groupe OpenStreetMap, sans dépasser le budget de maillages", () => {
        const { osm } = setup(true);
        expect(osm.getObjectByName("verdure").geometry.getAttribute("position").count).toBeGreaterThan(0);
        const plates = osm.getObjectByName("noms-de-rues");
        expect(plates.children.map((c) => c.name)).toEqual(["rue-Corniche"]);
        let meshes = 0;
        osm.traverse((o) => {
            if (o instanceof Mesh || o instanceof LineSegments)
                meshes++;
        });
        expect(meshes).toBeLessThanOrEqual(MAX_CITY_MESHES);
    });
    it("APP-003: le chemin suivi est dans les voies, jaune sur la route", () => {
        const { osm } = setup();
        const colors = osm.getObjectByName("voies").geometry.getAttribute("color");
        const yellow = Array.from({ length: colors.count }, (_, i) => i).filter((i) => colors.getX(i) === Math.fround(1) && colors.getZ(i) < 0.5);
        expect(yellow.length).toBeGreaterThan(0);
    });
    it("APP-006: sans ville riche, la verdure et les noms des rues sont vides ; les plafonds réduisent arbres et mobilier", () => {
        const doc = withCanvasContext(new Window().document);
        const { osm } = createSouqScene(doc, souq, { richCity: false, maxTrees: 0, maxFurniture: 0, maxGeneratedLamps: 0 });
        expect(osm.getObjectByName("verdure").geometry.getAttribute("position").count).toBe(0);
        expect(osm.getObjectByName("noms-de-rues").children).toHaveLength(0);
        expect(instances(osm.getObjectByName("arbres"))).toBe(0);
        expect(osm.getObjectByName("jardinieres")).toBeUndefined();
        expect(osm.getObjectByName("mobilier").geometry.hasAttribute("position")).toBe(false);
    });
    it("APP-009: les marquages des voies sont dans le maillage des voies, et un profil léger les retire", () => {
        const doc = withCanvasContext(new Window().document);
        const vertices = (markings) => createSouqScene(doc, souq, { markings }).osm.getObjectByName("voies").geometry.getAttribute("position").count;
        expect(vertices(true)).toBeGreaterThan(vertices(false));
        expect(createSouqScene(doc, souq, { markings: false }).osm.children).toHaveLength(createSouqScene(doc, souq).osm.children.length);
    });
    it("APP-001: le fondu efface verdure et noms des rues, la zone tapis les découpe, et sans ville rien n'est rendu", () => {
        const { world, osm } = setup();
        const planes = [new Plane()];
        setCityOpacity(world, 0.3, planes);
        const plate = osm.getObjectByName("noms-de-rues").children[0];
        for (const mesh of [osm.getObjectByName("verdure"), plate]) {
            const material = mesh.material;
            expect([mesh.name, material.transparent, material.opacity, material.clippingPlanes === planes]).toEqual([mesh.name, true, 0.3, true]);
        }
        setCityOpacity(world, 0, planes);
        expect(world.visible).toBe(false);
    });
    it("APP-008: les façades sont dans le maillage des bâtiments, sans maillage ni matériau de plus, et s'effacent avec la ville (APP-001)", () => {
        const doc = withCanvasContext(new Window().document);
        const [bare, detailed] = [createSouqScene(doc, souq), createSouqScene(doc, souq, { facades: "full" })];
        const count = (s) => s.city.getObjectByName("batiments").geometry.getAttribute("position").count;
        expect(count(detailed)).toBeGreaterThan(count(bare));
        expect(materials(detailed.world)).toHaveLength(materials(bare.world).length);
        expect(detailed.osm.children).toHaveLength(bare.osm.children.length);
        setCityOpacity(detailed.world, 0, []);
        expect(detailed.world.visible).toBe(false);
        setCityOpacity(detailed.world, 0.4, []);
        expect(materials(detailed.world).every((m) => m.transparent && m.opacity === 0.4)).toBe(true);
    });
    it("APP-012: les matériaux locaux habillent la ville OpenStreetMap, dans le budget de maillages, et s'effacent avec elle (APP-001)", () => {
        const doc = withCanvasContext(new Window().document);
        const planes = [new Plane()];
        const { world, osm } = createSouqScene(doc, souq, { facades: "full", outlines: true, materials: testMaterials() });
        const local = osm.getObjectByName("materiaux-locaux");
        expect(local.children.length).toBeGreaterThan(0);
        let meshes = 0;
        osm.traverse((o) => {
            if (o instanceof Mesh || o instanceof LineSegments)
                meshes++;
        });
        expect(meshes).toBeLessThanOrEqual(MAX_CITY_MESHES);
        setCityOpacity(world, 0.4, planes);
        for (const mesh of local.children) {
            const material = mesh.material;
            expect(material.transparent && material.opacity === 0.4).toBe(true);
            expect(material.clippingPlanes).toBe(planes);
        }
        setCityOpacity(world, 0, planes);
        expect(world.visible).toBe(false);
        expect(createSouqScene(doc, souq, { facades: "full" }).osm.getObjectByName("materiaux-locaux")).toBeUndefined();
        // Sans détail de façade (repli), aucun placage : les matériaux suivent le profil (APP-006).
        expect(createSouqScene(doc, souq, { materials: testMaterials() }).osm.getObjectByName("materiaux-locaux").children).toEqual([]);
    });
});
