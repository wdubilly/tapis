// L'habillage de la ville : tout ce qui fait son style, séparé du générateur qui, lui, décide où vont les choses (rues, trottoirs,
// bâtiments, mobilier, arbres, figurants). Un habillage dit avec quoi on les dessine : le matériau des surfaces, les modèles du
// mobilier, le pack d'arbres et de figurants, le rendu des couleurs. Changer d'habillage ne touche à aucune règle de placement.
// Seul « stylisé » existe : un autre habillage (réaliste) s'ajoute à SKINS sans rien changer ailleurs.
import { NoToneMapping } from "three";
import { STYLISED_FURNITURE } from "./furniture.js";
import { toonSurface } from "./toon.js";
/** Le style dessiné jusqu'ici : matériau toon à paliers, mobilier produit par code, arbres Quaternius, figurants embarqués. */
export const STYLISE = {
    id: "stylise",
    // Fonctions appelées à l'usage seulement : toon.js et furniture.js lisent l'habillage, l'habillage les lit (imports croisés).
    surface: (parameters) => toonSurface(parameters),
    furniture: (kind) => STYLISED_FURNITURE[kind]?.() ?? [],
    loadTrees: async () => (await import("./tree-assets.js")).loadBundledTreePack(),
    loadTraffic: async () => (await import("./traffic-assets.js")).loadBundledModels(),
    toneMapping: NoToneMapping,
    exposure: 1,
};
export const SKINS = { stylise: STYLISE };
export const DEFAULT_SKIN = "stylise";
export const isSkinId = (id) => Object.hasOwn(SKINS, id);
let current = STYLISE;
/** L'habillage en cours : une seule ville se dessine à la fois. */
export const skin = () => current;
/** Choisit l'habillage des villes construites ensuite : un identifiant de SKINS, ou un habillage complet (essais). */
export function useSkin(choice) {
    current = typeof choice === "object" && choice !== null ? choice : SKINS[isSkinId(choice) ? choice : DEFAULT_SKIN];
    return current;
}
/** Le rendu des couleurs de l'habillage, à poser sur le moteur de rendu. */
export function applySkinRendering(renderer, chosen = current) {
    renderer.toneMapping = chosen.toneMapping;
    renderer.toneMappingExposure = chosen.exposure;
}
