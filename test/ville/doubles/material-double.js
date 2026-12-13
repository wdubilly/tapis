// Doublure de test : une petite bibliothèque de matériaux, textures factices embarquées. Aucun code de l'application ne l'importe.
import { Texture } from "three";
import { parseLibrary } from "../../../ville/js/city/material-library.js";
const JPEG = "data:image/jpeg;base64,AAAA";
export const materialEntry = (id) => ({ id, label: id, asset: `A${id}`, sizeM: 2, colour: "#c99a6b", tints: ["#c99a6b", "#d2b48c"], albedo: `${JPEG}${id}`, normal: `${JPEG}n${id}` });
export const rawLibrary = (patch = {}) => ({
    schema: 1,
    itinerary: "test",
    colours: { source: "photos" },
    textureSizePx: 256,
    materials: [materialEntry("enduit"), materialEntry("bois")],
    families: { ancien: ["enduit", "bois"], village: ["bois"], recent: ["enduit"], provencale: ["enduit"] },
    ...patch,
});
export const testLibrary = (patch = {}) => parseLibrary(rawLibrary(patch));
/** Une bibliothèque prête pour la scène, dont les textures sont créées sans rien décoder. */
export function testMaterials(library = testLibrary()) {
    const loaded = [];
    return { library, loaded, texture: (url) => { loaded.push(url); return new Texture(); } };
}
