// La recette des bâtiments d'une région (APP-008) : ce que portent ses façades. Volets et balcons partout par défaut ;
// escaliers de secours et enseignes lumineuses là où la recette les demande (Amérique du Nord) ; la varangue créole, véranda
// à poteaux et lambrequins, sur une part des maisons basses (océan Indien) ; azulejos (Portugal) et moucharabiehs (Golfe) sur
// une part des façades (facade-ornaments.js) ; `reflet` : la part du ciel clair reflétée par les vitres (0 : la vitre de la palette) ;
// `matieres` : les matières calculées des murs par famille (material-recipe.js), enduit et un peu de bois et de pierre par défaut. Rien de tout cela n'est écrit pour une ville.
import { readMatieres } from "./material-recipe.js";
export const DEFAULT_BUILDINGS = { volets: true, balcons: true, escalierSecours: false, enseignes: false, varangue: 0, azulejos: 0, moucharabieh: 0, reflet: 0,
    matieres: { provencale: ["enduit"], village: ["enduit", "bois"], ancien: ["enduit", "pierre"], recent: ["enduit"] } };
const SHARES = ["varangue", "azulejos", "moucharabieh", "reflet"];
const FLAGS = ["volets", "balcons", "escalierSecours", "enseignes"];
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** La recette complétée des valeurs par défaut, ou undefined si une clé est inconnue ou mal formée. */
export function readBuildings(v) {
    if (!isObject(v))
        return undefined;
    const fine = Object.entries(v).every(([k, x]) => (k === "matieres" ? readMatieres(x) !== undefined : FLAGS.includes(k) ? typeof x === "boolean" : SHARES.includes(k) && Number.isFinite(x) && x >= 0 && x <= 1));
    return fine ? { ...DEFAULT_BUILDINGS, ...v } : undefined;
}
