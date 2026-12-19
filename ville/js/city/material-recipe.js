// Les matières calculées d'une région (APP-008) : la recette des bâtiments (`matieres`, building-style.js) dit quelles matières portent
// les murs de chaque famille de façades ; les motifs sont calculés sur l'appareil (material-patterns.js) et teints des couleurs de murs
// de la palette. Même forme que la bibliothèque des photos (material-library.js) : les placages des murs (material-mesh.js) ne changent pas.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace } from "three";
import { albedoPixels, normalPixels, patternOf } from "./material-patterns.js";
/** Les familles de façades qu'une recette doit couvrir (facade-family.js). */
export const MATERIAL_FAMILIES = ["provencale", "village", "ancien", "recent"];
/** Les matières qu'une recette peut demander : nom affiché, mètres de mur couverts par une texture, creux des joints, et leurs teintes
 *  propres (la brique reste de terre cuite) ; sans teintes, celles des murs de la palette. */
export const RECIPE_MATERIALS = {
    enduit: { label: "Enduit", sizeM: 2.5, strength: 0.3 },   // à peine : le rendu à paliers ferait des taches d'un relief plus marqué
    brique: { label: "Brique", sizeM: 1.2, strength: 5, tints: [0xa9573d, 0xb8694a, 0x93503a, 0xc27c5c] },
    pierre: { label: "Pierre de taille", sizeM: 2.4, strength: 4 },
    bois: { label: "Bois", sizeM: 1.6, strength: 3 },
};
/** Côté d'une texture calculée, en pixels : 64 Kio de couleur et autant de normale par matière. */
export const RECIPE_TEXTURE_PX = 128;
/** Un mur ne porte pas plus de matières que la bibliothèque des photos (un maillage par matière). */
export const MAX_RECIPE_MATERIALS = 3;
const isList = (v) => Array.isArray(v) && v.length > 0 && v.every((k) => Object.hasOwn(RECIPE_MATERIALS, k));
/** La recette `matieres` lue : chaque famille nommée, des matières connues, trois au plus en tout ; sinon undefined. */
export function readMatieres(v) {
    if (typeof v !== "object" || v === null || Array.isArray(v))
        return undefined;
    const fine = MATERIAL_FAMILIES.every((f) => isList(v[f])) && Object.keys(v).every((k) => MATERIAL_FAMILIES.includes(k));
    return fine && new Set(Object.values(v).flat()).size <= MAX_RECIPE_MATERIALS ? v : undefined;
}
const url = (id, part) => `recette:${id}:${part}`;
/**
 * La bibliothèque de la recette `matieres`, teinte des couleurs de murs `tints` de la palette : celle qu'attendent les placages,
 * avec ses images déjà calculées (`pixels`, par adresse) ; `briques`, si la région en donne, remplace les teintes de terre cuite de la brique.
 */
export function recipeLibrary(matieres, tints, label = "recette", briques) {
    const ids = [...new Set(MATERIAL_FAMILIES.flatMap((f) => matieres[f]))];
    const pixels = new Map();
    const materials = ids.map((id) => {
        const kind = RECIPE_MATERIALS[id], pattern = patternOf(id, RECIPE_TEXTURE_PX), albedo = albedoPixels(pattern);
        pixels.set(url(id, "couleur"), albedo.pixels).set(url(id, "normale"), normalPixels(pattern, kind.strength));
        return { id, label: kind.label, asset: "recette", sizeM: kind.sizeM, colour: albedo.mean * 0x010101, tints: (id === "brique" ? briques : undefined) ?? kind.tints ?? tints, albedo: url(id, "couleur"), normal: url(id, "normale") };
    });
    return { library: { itinerary: label, provisional: false, textureSizePx: RECIPE_TEXTURE_PX, materials, families: { ...matieres } }, pixels };
}
/** Les matières d'une recette, comme `localMaterialsFor` les rend : la bibliothèque, et ses textures créées une fois. */
export function recipeMaterials(matieres, tints, label, briques) {
    const { library, pixels } = recipeLibrary(matieres, tints, label, briques);
    const cache = new Map();
    return {
        library,
        texture: (address, colour) => {
            if (!cache.has(address)) {
                const texture = new DataTexture(pixels.get(address), RECIPE_TEXTURE_PX, RECIPE_TEXTURE_PX, RGBAFormat);
                texture.wrapS = RepeatWrapping;
                texture.wrapT = RepeatWrapping;
                texture.magFilter = LinearFilter;
                texture.minFilter = LinearMipmapLinearFilter;
                texture.generateMipmaps = true;
                if (colour)
                    texture.colorSpace = SRGBColorSpace;
                texture.needsUpdate = true;
                cache.set(address, texture);
            }
            return cache.get(address);
        },
    };
}
