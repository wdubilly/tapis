import { Group, InstancedMesh } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_FURNITURE, MAX_TREES, MAX_TREE_TRIANGLES, buildFurniture, buildTrees, nearest, routeYaw } from "../../../ville/js/city/props.js";
import { BENCH_LENGTH_M, LAMP_HEIGHT_M } from "../../../ville/js/city/furniture.js";
import { testPack } from "../doubles/tree-pack-double.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }]);
const at = (kind, x) => ({ kind, source: "osm", at: { x, z: -50 } });
/** Nombre de sommets du mobilier produit : le modèle de chaque pièce est un détail de `furniture.ts`. */
const vertices = (props, max) => buildFurniture(props, route, max).geometry.getAttribute("position").count;
const BENCH_VERTICES = vertices([at("bench", 1)]);
describe("arbres et mobilier urbain", () => {
    it("APP-003: garde les éléments les plus proches du parcours, dans la limite du plafond", () => {
        const props = [at("tree", 40), at("tree", 2), at("tree", 9)];
        expect(nearest(props, route, 2).map((p) => p.at.x)).toEqual([2, 9]);
    });
    it("APP-003: les arbres sont les instances d'un seul maillage, plafonnées", () => {
        const many = Array.from({ length: MAX_TREES + 50 }, (_, i) => at("tree", i + 1));
        const trees = buildTrees([...many, at("bench", 1)], route);
        expect(trees).toBeInstanceOf(InstancedMesh);
        expect(trees.count).toBe(MAX_TREES);
        expect(trees.name).toBe("arbres");
        expect(buildTrees([], route).count).toBe(0);
    });
    it("APP-009: les arbres du relevé passent avant ceux d'alignement, qui complètent jusqu'au plafond", () => {
        const aligned = Array.from({ length: 10 }, (_, i) => ({ kind: "tree", source: "generated", at: { x: i + 100, z: 0 } }));
        const trees = buildTrees([at("tree", 1), at("tree", 2)], route, undefined, 5, aligned);
        expect(trees.count).toBe(5);
    });
    it("APP-006: un plafond de profil réduit arbres et mobilier, sans dépasser celui des données", () => {
        const many = Array.from({ length: 20 }, (_, i) => at("tree", i + 1));
        expect(buildTrees(many, route, undefined, 5).count).toBe(5);
        expect(buildTrees(many, route, undefined, MAX_TREES * 10).count).toBe(20);
        const benches = Array.from({ length: 20 }, (_, i) => at("bench", i));
        expect(vertices(benches, 4)).toBe(4 * BENCH_VERTICES);
        expect(vertices(benches, MAX_FURNITURE * 10)).toBe(20 * BENCH_VERTICES);
    });
    it("APP-009: le mobilier est fusionné en un seul maillage coloré, plafonné, posé au sol, sans arbre", () => {
        const furniture = buildFurniture([at("lamp", 3), at("bench", -3), at("bin", 2), at("sign", -2), at("tree", 1)], route);
        expect(furniture.name).toBe("mobilier");
        const geometry = furniture.geometry;
        geometry.computeBoundingBox();
        // Le lampadaire est le plus haut (4,5 m) ; rien ne flotte : tout part du sol.
        expect(geometry.boundingBox?.max.y).toBeCloseTo(LAMP_HEIGHT_M, 1);
        expect(geometry.boundingBox?.min.y).toBeCloseTo(0);
        expect(geometry.getAttribute("color").count).toBe(geometry.getAttribute("position").count);
        const capped = buildFurniture(Array.from({ length: MAX_FURNITURE + 20 }, (_, i) => at("bench", i)), route);
        expect(capped.geometry.getAttribute("position").count).toBe(MAX_FURNITURE * BENCH_VERTICES);
        expect(buildFurniture([at("tree", 1)], route).geometry.getAttribute("position")).toBeUndefined();
    });
    it("APP-009: le mobilier est tourné dans l'axe de la rue, jamais posé de travers", () => {
        // Parcours vers -z : l'axe de la rue fait un quart de tour avec l'axe X du modèle.
        expect(routeYaw({ x: 1, z: -50 }, route)).toBeCloseTo(Math.PI / 2);
        const bent = createPath([{ x: 0, z: 0 }, { x: 100, z: 0 }]);
        expect(routeYaw({ x: 99, z: 2 }, bent)).toBeCloseTo(0);
        const bench = buildFurniture([at("bench", 1)], route).geometry;
        bench.computeBoundingBox();
        // Le banc, long de 1,75 m, s'allonge le long du parcours (axe z) et non en travers.
        const box = bench.boundingBox;
        expect((box?.max.z ?? 0) - (box?.min.z ?? 0)).toBeCloseTo(BENCH_LENGTH_M, 1);
    });
    it("APP-003: avec le pack, les arbres sont ceux du pack, dans le plafond d'arbres et le plafond de triangles", async () => {
        const pack = await testPack();
        const many = Array.from({ length: MAX_TREES + 50 }, (_, i) => at("tree", i + 1));
        const trees = buildTrees(many, route, pack);
        expect(trees).toBeInstanceOf(Group);
        const placed = trees.children.filter((m) => m.name.startsWith("arbres-ecorce"));
        expect(placed.reduce((sum, m) => sum + m.count, 0)).toBe(MAX_TREES);
        const triangles = trees.children.reduce((sum, m) => {
            const mesh = m;
            return sum + mesh.count * ((mesh.geometry.getIndex()?.count ?? 0) / 3);
        }, 0);
        expect(triangles).toBeLessThanOrEqual(MAX_TREE_TRIANGLES);
        expect(buildTrees(many, route)).toBeInstanceOf(InstancedMesh);
    });
});
