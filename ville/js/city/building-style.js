// La recette des bâtiments d'une région (APP-008) : ce que portent ses façades. Volets et balcons partout par défaut ;
// escaliers de secours et enseignes lumineuses là où la recette les demande (Amérique du Nord) ; la varangue créole, véranda
// à poteaux et lambrequins, sur une part des maisons basses (océan Indien). Rien de tout cela n'est écrit pour une ville.
export const DEFAULT_BUILDINGS = { volets: true, balcons: true, escalierSecours: false, enseignes: false, varangue: 0 };
const FLAGS = ["volets", "balcons", "escalierSecours", "enseignes"];
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** La recette complétée des valeurs par défaut, ou undefined si une clé est inconnue ou mal formée. */
export function readBuildings(v) {
    if (!isObject(v))
        return undefined;
    const fine = Object.entries(v).every(([k, x]) => (FLAGS.includes(k) ? typeof x === "boolean" : k === "varangue" && Number.isFinite(x) && x >= 0 && x <= 1));
    return fine ? { ...DEFAULT_BUILDINGS, ...v } : undefined;
}
