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
describe("scène du souk", () => {
    it("laisse le fond vide pour le passthrough, avec une lumière, le sol, les bâtiments et la mention", () => {
        const { scene, camera, world, city, buildingCount } = setup();
        expect(scene.background).toBeNull();
        expect(scene.children.some((c) => c instanceof HemisphereLight)).toBe(true);
        expect(scene.children).toContain(world);
        expect(world.children).toContain(city);
        expect(city.getObjectByName("batiments")).toBeInstanceOf(Mesh);
        expect(city.getObjectByName("voies")).toBeInstanceOf(Mesh);
        expect(world.getObjectByName("attribution")).toBeInstanceOf(Mesh);
        expect(buildingCount).toBe(1);
        expect(camera.near).toBeGreaterThan(0);
    });
    it("APP-001: la zone tapis découpe la ville mais pas les mentions", () => {
        const { world, label } = setup();
        const planes = [new Plane()];
        setCityOpacity(world, 1, planes);
        const city = world.getObjectByName("ville");
        const cityMats = materials(city);
        expect(cityMats.length).toBeGreaterThan(0);
        expect(cityMats.every((m) => m.clippingPlanes === planes && m.clipIntersection)).toBe(true);
        expect(label.mesh.material.clippingPlanes).toBeNull();
    });
    it("APP-001: rend la ville transparente, puis invisible à opacité nulle", () => {
        const { world } = setup();
        setCityOpacity(world, 0.4, []);
        expect(world.visible).toBe(true);
        expect(materials(world).every((m) => m.transparent && m.opacity === 0.4)).toBe(true);
        setCityOpacity(world, 0, []);
        expect(world.visible).toBe(false);
        setCityOpacity(world, 1, []);
        expect(world.visible).toBe(true);
        expect(materials(world).every((m) => !m.transparent && m.opacity === 1)).toBe(true);
    });
    it("APP-003: le sol, les voies et les bâtiments ont chacun leur teinte, ceux-ci par sommet", () => {
        const { city } = setup();
        const color = (name) => city.getObjectByName(name).material;
        const [ground] = city.getObjectByName("osm").children;
        expect((ground?.material).color.getHex()).toBe(palette.ground);
        expect(color("voies").vertexColors).toBe(true);
        expect(color("batiments").vertexColors).toBe(true);
        expect(city.getObjectByName("batiments").geometry.getAttribute("color").count).toBeGreaterThan(0);
    });
    it("APP-003: les arbres sont un maillage instancié, le mobilier un maillage fusionné, dans le groupe OpenStreetMap", () => {
        const { osm } = setup();
        expect(instances(osm.getObjectByName("arbres"))).toBeGreaterThan(1); // l'arbre du relevé et ceux d'alignement
        expect(osm.getObjectByName("mobilier").geometry.getAttribute("position").count).toBeGreaterThan(0);
    });
    it("APP-001: le fondu de sécurité efface aussi les arbres et le mobilier", () => {
        const { world, osm } = setup();
        setCityOpacity(world, 0.3, []);
        for (const name of ["arbres", "mobilier", "batiments", "jardinieres"]) {
            osm.getObjectByName(name).traverse((o) => {
                if (o.material)
                    expect([o.name, o.material.transparent, o.material.opacity]).toEqual([o.name, true, 0.3]);
            });
        }
        setCityOpacity(world, 0, []);
        expect(world.visible).toBe(false);
    });
    it("range le sol, les voies et les bâtiments OpenStreetMap dans un groupe que le rendu Google peut masquer", () => {
        const { city, osm, label } = setup();
        expect(city.children).toContain(osm);
        expect(osm.children.map((c) => c.name)).toContain("batiments");
        label.setText("autre mention");
    });
    it("ignore ce qui n'est pas un maillage", () => {
        const { world } = setup();
        world.add(new Group());
        expect(() => {
            setCityOpacity(world, 0.5, []);
        }).not.toThrow();
    });
    it("APP-002: amène le point du parcours sous les pieds, le nez dans le sens de la marche", () => {
        const { city } = setup();
        // À 50 m, la ville est reculée de 50 m vers l'utilisateur (+Z).
        placeOnRoute(city, route, 50);
        expect(city.rotation.y).toBeCloseTo(0);
        expect(city.position.x).toBeCloseTo(0);
        expect(city.position.z).toBeCloseTo(50);
        // Sur le tronçon vers l'est, la ville a tourné d'un quart de tour et le point (50, -100) est sous l'utilisateur.
        placeOnRoute(city, route, 150);
        expect(city.rotation.y).toBeCloseTo(Math.PI / 2, 1);
        city.updateMatrixWorld();
        const under = city.localToWorld(city.position.clone().set(50, 0, -100));
        expect(under.x).toBeCloseTo(0, 1);
        expect(under.z).toBeCloseTo(0, 1);
        // sur le relief, la ville descend de la hauteur du sol sous les pieds ; un groupe sans relief reste à plat
        city.userData.heightAt = () => 12;
        placeOnRoute(city, route, 50);
        expect(city.position.y).toBe(-12);
        const bare = new Group();
        placeOnRoute(bare, route, 50);
        expect(bare.position.y).toBe(-0);
    });
});
describe("ambiance cartoon", () => {
    it("APP-003: la scène a un soleil, pour que les paliers du matériau toon se voient", () => {
        expect(setup().scene.children.some((child) => child instanceof DirectionalLight)).toBe(true);
    });
    it("QUA-020: sans option, aucun contour ; avec l'option, des traits dans le groupe de la ville", () => {
        expect(setup().osm.getObjectByName("contours")).toBeUndefined();
        expect(setup(false).osm.getObjectByName("contours")).toBeUndefined();
        expect(setup(true).osm.getObjectByName("contours")).toBeInstanceOf(LineSegments);
    });
    it("APP-001: les contours s'effacent avec la ville et sont découpés par la zone tapis", () => {
        const { world, osm } = setup(true);
        const planes = [new Plane()];
        setCityOpacity(world, 0.4, planes);
        const outlines = osm.getObjectByName("contours");
        const material = outlines.material;
        expect(material.transparent && material.opacity === 0.4).toBe(true);
        expect(material.clippingPlanes).toBe(planes);
    });
});
