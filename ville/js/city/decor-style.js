// Le décor d'une région (APP-009) : quels objets des recettes de mobilier poser le long du parcours, avec leur poids
// (les plus lourds reviennent plus souvent), et à quelle densité (1 : un objet tous les DECOR_SPACING_M, 0 : aucun).
import recipes from "../../assets/recettes-mobilier.json" with { type: "json" };
export const DEFAULT_DECOR = { objets: [], densite: 0 };
const isObject = (v) => typeof v === "object" && v !== null;
/** Le décor bien formé (objets connus des recettes, poids positifs, densité de 0 à 3), sinon undefined. */
export function readDecor(v) {
    const fine = isObject(v) && Array.isArray(v.objets) && Number.isFinite(v.densite) && v.densite >= 0 && v.densite <= 3
        && v.objets.every((o) => isObject(o) && Object.hasOwn(recipes, o.nom) && Number.isFinite(o.poids) && o.poids > 0);
    return fine ? { objets: v.objets.map((o) => ({ nom: o.nom, poids: o.poids })), densite: v.densite } : undefined;
}
