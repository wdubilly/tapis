// La ville posée sur son relief (gen-16) : les maillages sont faits à plat, puis chaque sommet est monté à la hauteur du sol sous
// lui (terrain.js). Les surfaces au sol (voies, trottoirs, verdure, eau, marquages) sont d'abord découpées en triangles de 10 m au
// plus, pour suivre les pentes au lieu de les traverser. Les maillages instanciés (arbres, mobilier) montent instance par
// instance, un objet déplacé (repère, figurant) monte d'un bloc. Chaque sommet garde sa montée (attribut `ground`) : les shaders
// qui lisent la hauteur au-dessus du sol (bordures, fenêtres, passages) la retranchent.
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Line, Matrix4, Mesh, Vector3 } from "three";
import { FLAT } from "./terrain.js";
/** Longueur maximale d'un côté de triangle au sol, en mètres (la grille de relief a des mailles de 20 m). */
export const DRAPE_EDGE_M = 10;
/** Un triangle presque horizontal sous 60 cm est au sol. */
export const GROUND_TOP_M = 0.6;
const FLAT_NORMAL = 0.9;
export const GROUND_ATTRIBUTE = "ground";
const IDENTITY = new Matrix4();
const [A, B, C] = [new Vector3(), new Vector3(), new Vector3()];
const U = new Vector3(), V = new Vector3();
/** Le triangle i est-il au sol et trop grand ? */
const tooBig = (position, i, maxEdge) => {
    [A, B, C].forEach((v, k) => v.fromBufferAttribute(position, i + k));
    if (Math.max(A.y, B.y, C.y) >= GROUND_TOP_M || Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) <= maxEdge)
        return false;
    const n = U.subVectors(B, A).cross(V.subVectors(C, A));
    return Math.abs(n.y) >= FLAT_NORMAL * n.length();
};
/** La géométrie dont les triangles au sol trop grands sont coupés en deux, par le milieu du plus long côté, jusqu'à `maxEdge`. */
export function tessellated(geometry, maxEdge = DRAPE_EDGE_M) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const position = flat.getAttribute("position"), count = position.count - (position.count % 3);
    const big = [];
    for (let i = 0; i < count; i += 3)
        if (tooBig(position, i, maxEdge))
            big.push(i);
    if (big.length === 0)
        return geometry;
    const names = Object.keys(flat.attributes), sources = names.map((n) => flat.getAttribute(n));
    const out = names.map(() => []);
    const vertexAt = (i) => sources.map((s) => Array.from(s.array.subarray(i * s.itemSize, (i + 1) * s.itemSize)));
    const emit = (v) => v.forEach((values, k) => out[k].push(...values));
    const mid = (a, b) => a.map((values, k) => values.map((x, c) => (x + b[k][c]) / 2));
    const length = (a, b) => Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1], a[0][2] - b[0][2]);
    const split = (a, b, c) => {
        const edges = [length(a, b), length(b, c), length(c, a)];
        const longest = edges.indexOf(Math.max(...edges));
        if (edges[longest] <= maxEdge)
            return [a, b, c].forEach(emit);
        const [x, y, z] = [[a, b, c], [b, c, a], [c, a, b]][longest];
        const m = mid(x, y);
        split(x, m, z);
        split(m, y, z);
    };
    const first = names.indexOf("position");
    [sources[0], sources[first]] = [sources[first], sources[0]];
    [names[0], names[first]] = [names[first], names[0]];
    const isBig = new Set(big);
    for (let i = 0; i < count; i += 3) {
        if (isBig.has(i))
            split(vertexAt(i), vertexAt(i + 1), vertexAt(i + 2));
        else
            for (let k = 0; k < 3; k++)
                emit(vertexAt(i + k));
    }
    const result = new BufferGeometry();
    names.forEach((n, k) => result.setAttribute(n, new Float32BufferAttribute(out[k], sources[k].itemSize, sources[k].normalized)));
    result.userData = geometry.userData;
    return result;
}
/** Monte chaque sommet de la hauteur du sol sous lui, et la retient dans l'attribut `ground`. */
export function raised(geometry, heightAt) {
    const position = geometry.getAttribute("position");
    const ground = new Float32Array(position.count);
    for (let i = 0; i < position.count; i++) {
        ground[i] = heightAt(position.getX(i), position.getZ(i));
        position.setY(i, position.getY(i) + ground[i]);
    }
    geometry.setAttribute(GROUND_ATTRIBUTE, new Float32BufferAttribute(ground, 1));
    position.needsUpdate = true;
    geometry.boundingBox = null;
    geometry.boundingSphere = null;
    return geometry;
}
const raiseInstances = (mesh, heightAt) => {
    const m = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        m.elements[13] += heightAt(m.elements[12], m.elements[14]);
        mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = null;
};
/** Pose le groupe de la ville sur le relief ; `skip` : les objets qui se posent eux-mêmes en marchant (circulation). */
export function drape(root, heightAt, skip = []) {
    if (heightAt === FLAT)
        return root;
    const done = new Map();
    const visit = (object) => {
        if (skip.includes(object))
            return;
        object.updateMatrix();
        if (!object.matrix.equals(IDENTITY)) {
            object.position.y += heightAt(object.position.x, object.position.z);
            return;
        }
        if (object instanceof InstancedMesh)
            raiseInstances(object, heightAt);
        else if (object instanceof Mesh || object instanceof Line) {
            const before = object.geometry;
            if (!done.has(before))
                done.set(before, raised(object instanceof Mesh ? tessellated(before) : before, heightAt));
            object.geometry = done.get(before);
        }
        object.children.forEach(visit);
    };
    root.children.forEach(visit);
    return root;
}
