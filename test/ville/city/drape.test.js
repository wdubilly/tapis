import { describe, expect, it } from "../../helpers/vitest.js";
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, InstancedMesh, LineSegments, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { DRAPE_EDGE_M, GROUND_ATTRIBUTE, drape, raised, tessellated } from "../../../ville/js/city/drape.js";
import { FLAT } from "../../../ville/js/city/terrain.js";
const slope = (x, z) => x / 10 + z / 20;   // 10 % vers l'est, 5 % vers le sud
const edges = (g) => {
    const p = g.getAttribute("position"), out = [];
    for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) {
        const [a, b] = [i + k, i + ((k + 1) % 3)];
        out.push(Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)));
    }
    return out;
};
describe("la ville posée sur son relief (gen-16)", () => {
    it("un sol de 40 m est coupé en triangles de 10 m au plus, ses couleurs suivent ; un toit ou un mur ne l'est pas", () => {
        const plane = new PlaneGeometry(40, 40).rotateX(-Math.PI / 2);
        plane.setAttribute("color", new Float32BufferAttribute(Array(12).fill(0.5), 3));
        const cut = tessellated(plane);
        expect(cut.getAttribute("position").count).toBeGreaterThan(30);
        expect(Math.max(...edges(cut))).toBeLessThanOrEqual(DRAPE_EDGE_M);
        expect(cut.getAttribute("color").array.every((c) => c === 0.5)).toBe(true);
        // un grand sol (400 m) : beaucoup de sommets créés, l'aire et les bords gardés
        const field = tessellated(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2));
        expect(Math.max(...edges(field))).toBeLessThanOrEqual(DRAPE_EDGE_M);
        expect(field.getAttribute("position").count / 3).toBeGreaterThan(1000);
        const roof = new PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(0, 7, 0);
        expect(tessellated(roof)).toBe(roof);
        const wall = new PlaneGeometry(40, 1);
        expect(tessellated(wall)).toBe(wall);
        // mélange : un grand triangle au sol, un mur ; seul le premier est coupé
        const mix = new BufferGeometry().setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, 30, 30, 0, 0, 0, 0, 0, 30, 0, 0, 0, 5, 0], 3));
        expect(tessellated(mix).getAttribute("position").count).toBeGreaterThan(6);
        // le plus long côté en premier, au milieu ou en dernier : toujours coupé par son milieu
        for (const tri of [[0, 0, 0, 30, 0, 0, 15, 0, 3], [15, 0, 3, 0, 0, 0, 30, 0, 0], [0, 0, 0, 15, 0, 3, 30, 0, 0]]) {
            const one = tessellated(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(tri, 3)));
            expect(Math.max(...edges(one))).toBeLessThanOrEqual(DRAPE_EDGE_M);
        }
    });
    it("chaque sommet monte de la hauteur du sol sous lui, et la retient", () => {
        const g = raised(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([10, 1, 0, 0, 0, 20], 3)), slope);
        expect(Array.from(g.getAttribute("position").array)).toEqual([10, 2, 0, 0, 1, 20]);
        expect(Array.from(g.getAttribute(GROUND_ATTRIBUTE).array)).toEqual([1, 1]);
    });
    it("le groupe : maillages, lignes et instances montent ; un objet déplacé monte d'un bloc ; la circulation et une ville plate, non", () => {
        const root = new Group(), material = new MeshBasicMaterial();
        const shared = new BoxGeometry(1, 1, 1).translate(10, 0.5, 0);
        const [a, b] = [new Mesh(shared, material), new Mesh(shared, material)];
        const line = new LineSegments(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([20, 0, 0, 20, 1, 0], 3)));
        const trees = new InstancedMesh(new BoxGeometry(), material, 2);
        trees.setMatrixAt(0, new Matrix4().makeTranslation(10, 0, 0));
        trees.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, 20));
        const moved = new Group();
        moved.position.set(30, 0, 0);
        moved.add(new Mesh(new BoxGeometry(), material));
        const traffic = new Group();
        traffic.position.set(30, 0, 0);
        const inner = new Group();
        inner.add(a, b, line);
        root.add(inner, trees, moved, traffic);
        expect(drape(root, slope, [traffic])).toBe(root);
        expect(a.geometry).toBe(b.geometry);   // une géométrie partagée ne monte qu'une fois
        a.geometry.computeBoundingBox();
        expect(a.geometry.boundingBox.min.y).toBeCloseTo(0.925);
        expect(line.geometry.getAttribute("position").getY(1)).toBeCloseTo(3);
        const m = new Matrix4();
        trees.getMatrixAt(1, m);
        expect(m.elements[13]).toBeCloseTo(1);
        expect([moved.position.y, traffic.position.y]).toEqual([3, 0]);
        const flat = new Group().add(new Mesh(new BoxGeometry(), material));
        drape(flat, FLAT);
        expect(flat.children[0].geometry.getAttribute(GROUND_ATTRIBUTE)).toBeUndefined();
    });
});
