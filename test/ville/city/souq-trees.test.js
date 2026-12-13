import { Plane } from "three";
import { Window } from "happy-dom";
import { Group } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_TREES } from "../../../ville/js/city/props.js";
import { createSouqScene, setCityOpacity } from "../../../ville/js/city/souq.js";
import { testPack } from "../doubles/tree-pack-double.js";
const souq = {
    origin: [51.5, 25.3],
    route: createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]),
    palette: { ground: 0x808080, road: 0x202020, buildings: [0xff0000] },
    roads: [],
    areas: [],
    hedges: [],
    props: Array.from({ length: MAX_TREES + 40 }, (_, i) => ({ kind: "tree", source: "osm", at: { x: 3 + i, z: -(i % 90) } })),
    buildings: [],
};
async function scene() {
    const doc = withCanvasContext(new Window().document);
    return createSouqScene(doc, souq, { trees: await testPack() });
}
// arbres posés : un maillage instancié, ou un groupe (essences de la région, gen-07) dont on additionne les instances
const instances = (o) => (o.isInstancedMesh ? o.count : o.children.reduce((sum, c) => sum + instances(c), 0));
describe("ville avec les arbres du pack", () => {
    it("APP-003: les arbres du pack remplacent l'arbre procédural, dans le plafond d'arbres", async () => {
        const { osm } = await scene();
        const trees = osm.getObjectByName("arbres");
        expect(trees).toBeInstanceOf(Group);
        const bark = trees.children.filter((m) => m.name.startsWith("arbres-ecorce"));
        expect(bark.reduce((sum, m) => sum + m.count, 0)).toBe(MAX_TREES);
        // à Doha (région golfe), palmiers et feuillus du pack se partagent les arbres
        expect(bark.some((m) => m.name.includes("palmier")) && bark.some((m) => !m.name.includes("palmier"))).toBe(true);
    });
    it("APP-001: le fondu de sécurité efface les arbres du pack et la zone tapis les découpe", async () => {
        const { world, osm } = await scene();
        const planes = [new Plane()];
        setCityOpacity(world, 0.3, planes);
        const meshes = osm.getObjectByName("arbres").children;
        expect(meshes.length).toBeGreaterThan(0);
        for (const mesh of meshes) {
            const material = mesh.material;
            expect([mesh.name, material.transparent, material.opacity, material.clippingPlanes === planes, material.clipIntersection]).toEqual([mesh.name, true, 0.3, true, true]);
        }
        setCityOpacity(world, 0, planes);
        expect(world.visible).toBe(false);
    });
    it("APP-009: sans arbre au relevé, les arbres d'alignement le long des voies sont plantés", () => {
        const doc = withCanvasContext(new Window().document);
        const bare = { ...souq, props: [], roads: [{ highway: "tertiary", id: 3, points: [{ x: 0, z: 0 }, { x: 0, z: -200 }] }] };
        const { osm } = createSouqScene(doc, bare);
        expect(instances(osm.getObjectByName("arbres"))).toBeGreaterThan(5);
    });
});
