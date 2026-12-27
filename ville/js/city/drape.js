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
/** Un tableau de nombres qui grandit (sommets créés, triangles émis), sans tableaux intermédiaires. */
const grower = (n, Kind = Float32Array) => {
    const g = { data: new Kind(Math.max(16, n)), length: 0 };
    g.push = (x) => {
        if (g.length === g.data.length) {
            const bigger = new Kind(g.data.length * 2);
            bigger.set(g.data);
            g.data = bigger;
        }
        g.data[g.length++] = x;
    };
    return g;
};
/**
 * La géométrie dont les triangles au sol trop grands sont coupés en deux, par le milieu du plus long côté, jusqu'à `maxEdge`.
 * Les sommets (tous attributs à la suite) vivent dans un seul tableau, les triangles sont des indices : le chargement d'une ville
 * en dépend.
 */
export function tessellated(geometry, maxEdge = DRAPE_EDGE_M) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const position = flat.getAttribute("position"), count = position.count - (position.count % 3);
    const big = new Uint8Array(count / 3);
    let cut = false;
    for (let i = 0; i < count; i += 3)
        cut = (big[i / 3] = tooBig(position, i, maxEdge) ? 1 : 0) === 1 || cut;
    if (!cut)
        return geometry;
    const sources = Object.entries(flat.attributes), stride = sources.reduce((s, [, a]) => s + a.itemSize, 0);
    const at = sources.map((_, k) => sources.slice(0, k).reduce((s, [, a]) => s + a.itemSize, 0));
    const posAt = at[sources.findIndex(([n]) => n === "position")];
    // les sommets des triangles à couper, et ceux qu'on crée, à la suite ; un triangle gardé lit directement la source (indice −1 − i)
    const verts = grower(1024), tris = grower(count, Int32Array);
    const load = (i) => {
        sources.forEach(([, a]) => { for (let c = 0; c < a.itemSize; c++) verts.push(a.array[i * a.itemSize + c]); });
        return verts.length / stride - 1;
    };
    const d = (a, b) => Math.hypot(verts.data[a * stride + posAt] - verts.data[b * stride + posAt], verts.data[a * stride + posAt + 1] - verts.data[b * stride + posAt + 1], verts.data[a * stride + posAt + 2] - verts.data[b * stride + posAt + 2]);
    const mid = (a, b) => {
        for (let c = 0; c < stride; c++)
            verts.push((verts.data[a * stride + c] + verts.data[b * stride + c]) / 2);
        return verts.length / stride - 1;
    };
    const stack = [];
    for (let i = 0; i < count; i += 3) {
        if (!big[i / 3]) {
            tris.push(-1 - i), tris.push(-2 - i), tris.push(-3 - i);
            continue;
        }
        stack.push([load(i), load(i + 1), load(i + 2)]);
        while (stack.length > 0) {
            const [a, b, c] = stack.pop();
            const [ab, bc, ca] = [d(a, b), d(b, c), d(c, a)], longest = Math.max(ab, bc, ca);
            if (longest <= maxEdge) {
                tris.push(a), tris.push(b), tris.push(c);
                continue;
            }
            const [x, y, z] = longest === ab ? [a, b, c] : longest === bc ? [b, c, a] : [c, a, b];
            const m = mid(x, y);
            stack.push([m, y, z], [x, m, z]);
        }
    }
    const result = new BufferGeometry();
    sources.forEach(([name, a], k) => {
        const size = a.itemSize, out = new Float32Array(tris.length * size);
        for (let t = 0; t < tris.length; t++) {
            const v = tris.data[t];
            if (v < 0)
                for (let c = 0; c < size; c++)
                    out[t * size + c] = a.array[(-1 - v) * size + c];
            else
                for (let c = 0; c < size; c++)
                    out[t * size + c] = verts.data[v * stride + at[k] + c];
        }
        result.setAttribute(name, new Float32BufferAttribute(out, size, a.normalized));
    });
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
