// Arbres et mobilier urbain de l'extrait OpenStreetMap, en très peu de maillages (72 images par seconde sur le Quest 3) :
// les arbres sont les instances d'un seul modèle, plafonnées en nombre ; le mobilier (lampadaires, bancs, poubelles, panneaux)
// est produit par code (`furniture.ts`) et fusionné en un seul maillage, posé au sol et tourné dans l'axe de la rue (APP-009).
import { CylinderGeometry, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { closest } from "./near-route.js";
import { colored, furnitureParts, mergeParts } from "./furniture.js";
import { buildPackTrees } from "./tree-instances.js";
import { MAX_MODEL_TRIANGLES } from "./tree-pack.js";
import { palmVariants } from "./palm.js";
import { modelParts } from "./furniture-models.js";
import { toonMaterial } from "./toon.js";
import { DEFAULT_VEGETATION } from "./vegetation-region.js";
/** Plafond des arbres dessinés : les plus proches du parcours d'abord. */
export const MAX_TREES = 300;
/** Plafond de triangles de tous les arbres du pack ensemble : MAX_TREES arbres de la taille maximale d'un modèle. */
export const MAX_TREE_TRIANGLES = MAX_TREES * MAX_MODEL_TRIANGLES;
/** Plafond du mobilier (lampadaires, bancs, poubelles, panneaux) fusionné dans un maillage. */
export const MAX_FURNITURE = 400;
/** Plafond propre aux lampadaires produits par règle (APP-013) : le mobilier du relevé n'est jamais évincé par du mobilier inventé. */
export const MAX_GENERATED_LAMPS = 300;
export const countSources = (props) => ({
    osm: props.filter((p) => p.source === "osm").length,
    generated: props.filter((p) => p.source === "generated").length,
});
/** Un arbre : tronc brun et couronne verte. */
export const treeModel = () => mergeGeometries([colored(new CylinderGeometry(0.15, 0.2, 2.4, 6), 0x6b4a2b, 0, 1.2, 0), colored(new IcosahedronGeometry(1.7, 0), 0x3f7a3a, 0, 3.4, 0)]);
/** Les `max` éléments les plus proches du parcours (les autres ne se verront pas pendant la marche). */
export const nearest = (props, route, max) => closest(props, route, max, (p) => p.at);
/**
 * Les arbres, dans le plafond MAX_TREES : ceux du pack Quaternius s'il est chargé (instances par variante), sinon l'arbre
 * procédural, un seul maillage instancié.
 */
export function buildTrees(props, route, pack, max = MAX_TREES, aligned = [], vegetation = DEFAULT_VEGETATION) {
    const real = nearest(props.filter((p) => p.kind === "tree"), route, Math.min(max, MAX_TREES));
    const trees = [...real, ...nearest(aligned, route, Math.min(max, MAX_TREES) - real.length)];
    const regional = regionalPack(pack, vegetation.essences);
    const drawn = regional ? buildPackTrees(trees, regional, vegetation.essences) : simpleTrees(trees);
    // Les pieds des arbres dessinés : leurs ombres de contact (contact-shadows.js).
    drawn.userData["spots"] = trees.map((t) => ({ at: t.at, kind: "tree" }));
    return drawn;
}
/** L'arbre procédural, un seul maillage instancié. */
function simpleTrees(trees) {
    const mesh = new InstancedMesh(treeModel(), new MeshLambertMaterial({ vertexColors: true }), trees.length);
    for (const [i, tree] of trees.entries())
        mesh.setMatrixAt(i, new Matrix4().makeTranslation(tree.at.x, 0, tree.at.z));
    mesh.name = "arbres";
    return mesh;
}
/**
 * Le pack de la région : celui chargé, complété des palmiers et des cyprès si la région en veut (gen-07) ; sans pack chargé, l'arbre simple tient
 * lieu de feuillu. Sans palmier voulu, le pack tel quel (ou rien : l'arbre simple en un seul maillage).
 */
export function regionalPack(pack, essences) {
    const extra = [...(essences.palmier ? palmVariants() : []), ...(essences.cypres ? cypressVariants() : [])];
    if (extra.length === 0)
        return pack;
    const base = pack ?? { variants: [{ name: "feuillu-simple", bark: treeModel(), leaves: null }], barkMaterial: toonMaterial({ vertexColors: true }) };
    return { ...base, variants: [...base.variants, ...extra] };
}
/** Les deux cyprès du pack Kenney Suburban (7 et 10 m), en une seule géométrie colorée chacun, comme les palmiers. */
export const cypressVariants = () => ["cypres-1", "cypres-2"].map((name) => ({ name, essence: "cypres", bark: modelParts(name)[0], leaves: null }));
/** Le cap de la rue à l'endroit du mobilier : celui du parcours au sommet le plus proche, pour que rien ne soit posé de travers. */
export function routeYaw(at, route) {
    const points = route.points;
    const distances = points.map((p) => Math.hypot(p.x - at.x, p.z - at.z));
    const i = distances.indexOf(Math.min(...distances));
    // Un parcours a toujours au moins deux points (`createPath`) : le dernier sommet se lit sur le segment qui le précède.
    const j = i + 1 < points.length ? i + 1 : i - 1;
    const [from, to] = j > i ? [points[i], points[j]] : [points[j], points[i]];
    return Math.atan2(-(to.z - from.z), to.x - from.x);
}
/**
 * Le mobilier : un seul maillage fusionné, vide s'il n'y en a pas. Les objets du relevé et les lampadaires produits ont chacun
 * leur plafond ; `userData.sources` dit combien de chaque provenance sont dessinés.
 */
export function buildFurniture(props, route, max = MAX_FURNITURE, generated = [], maxGenerated = MAX_GENERATED_LAMPS) {
    const real = nearest(props.filter((p) => p.kind !== "tree"), route, Math.min(max, MAX_FURNITURE));
    const kept = [...real, ...nearest(generated, route, Math.min(maxGenerated, MAX_GENERATED_LAMPS))];
    const parts = kept.flatMap((prop) => furnitureParts(prop, prop.yaw ?? routeYaw(prop.at, route)));
    const mesh = new Mesh(mergeParts(parts), new MeshLambertMaterial({ vertexColors: true }));
    mesh.name = "mobilier";
    mesh.userData["sources"] = countSources(kept);
    mesh.userData["lamps"] = kept.filter((p) => p.kind === "lamp").map((p) => ({ at: p.at, yaw: p.yaw ?? routeYaw(p.at, route) }));
    return mesh;
}
