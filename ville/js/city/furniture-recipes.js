// Le mobilier par recettes (APP-009) : chaque objet est une liste de formes simples (boîte, cylindre, cône, boule, anneau),
// avec leur taille, leur place, leur teinte (ou des rayures), une inclinaison et un étirement. Les recettes sont des données
// (ville/assets/recettes-mobilier.json) : un nouvel objet s'y écrit sans toucher au code. Posé au sol (y = 0), long sur X.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Quaternion, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import raw from "../../assets/recettes-mobilier.json" with { type: "json" };
/** Le nombre de valeurs de `taille` de chaque forme. */
export const SHAPES = { boite: 3, cylindre: 3, cone: 2, boule: 1, anneau: 2 };
const isHex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const isTriple = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const isPart = (p) => typeof p === "object" && p !== null && Object.hasOwn(SHAPES, p.forme)
    && Array.isArray(p.taille) && p.taille.length === SHAPES[p.forme] && p.taille.every((n) => Number.isFinite(n) && n > 0)
    && isTriple(p.a) && (isHex(p.teinte) !== (Array.isArray(p.rayures) && p.rayures.length >= 2 && p.rayures.every(isHex)))
    && (p.incline === undefined || isTriple(p.incline)) && (p.echelle === undefined || isTriple(p.echelle))
    && (p.segments === undefined || (Number.isInteger(p.segments) && p.segments >= 3))
    && (p.arrondi === undefined || (Number.isFinite(p.arrondi) && p.arrondi > 0));
/** Lit et valide les recettes : un nom → au moins une partie bien formée ; refuse le reste en nommant l'objet. */
export function readFurnitureRecipes(file) {
    if (typeof file !== "object" || file === null)
        throw new Error("mobilier : recettes attendues");
    for (const [name, recipe] of Object.entries(file)) {
        if (!Array.isArray(recipe?.parties) || recipe.parties.length === 0 || !recipe.parties.every(isPart))
            throw new Error(`mobilier ${name} : recette invalide`);
    }
    return file;
}
export const FURNITURE_RECIPES = readFurnitureRecipes(raw);
export const RECIPE_KINDS = Object.keys(FURNITURE_RECIPES);
/** La forme brute d'une partie, centrée sur l'origine. */
function shapeOf(p) {
    const [a, b, c] = p.taille;
    const n = p.segments ?? 8;
    if (p.forme === "boite")
        return p.arrondi === undefined ? new BoxGeometry(a, b, c) : new RoundedBoxGeometry(a, b, c, 1, p.arrondi);
    if (p.forme === "cylindre")
        return new CylinderGeometry(a, b, c, n);
    if (p.forme === "cone")
        return new ConeGeometry(a, b, n, 1, p.rayures !== undefined);
    if (p.forme === "anneau")
        return new TorusGeometry(a, b, 6, n * 2);
    return new IcosahedronGeometry(a, p.facettes ? 0 : 1);
}
/** Une partie posée et colorée : teinte unie, ou rayures qui alternent d'un pan à l'autre (deux triangles par pan). */
export function partGeometry(p) {
    const shape = shapeOf(p);
    const solid = shape.index ? shape.toNonIndexed() : shape;
    solid.deleteAttribute("uv");
    const turn = new Quaternion().setFromEuler(new Euler(...(p.incline ?? [0, 0, 0]).map((d) => (d * Math.PI) / 180)));
    solid.applyMatrix4(new Matrix4().compose(new Vector3(...p.a), turn, new Vector3(...(p.echelle ?? [1, 1, 1]))));
    const tints = (p.rayures ?? [p.teinte]).map((hex) => new Color(hex));
    const count = solid.getAttribute("position").count;
    const colors = Array.from({ length: count }, (_, i) => tints[Math.floor(i / 6) % tints.length].toArray()).flat();
    solid.setAttribute("color", new Float32BufferAttribute(colors, 3));
    solid.computeVertexNormals();
    return solid;
}
const built = new Map();
/** Une copie de l'objet `kind` en une seule géométrie, prête à être tournée et posée (la recette n'est assemblée qu'une fois). */
export function recipeParts(kind, recipes = FURNITURE_RECIPES) {
    if (!built.has(kind) || recipes !== FURNITURE_RECIPES)
        built.set(kind, mergeGeometries(recipes[kind].parties.map(partGeometry)));
    return [built.get(kind).clone()];
}
