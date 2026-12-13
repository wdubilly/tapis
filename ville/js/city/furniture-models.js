// Le mobilier tiré de modèles CC0 (banc et poubelle de loafbrr, lampadaire et panneau de Kenney ; provenance dans
// ville/assets/PROVENANCE.md) : des triangles colorés par face, à l'échelle réelle, posés au sol (y = 0) ; le dossier du banc
// vers −Z, le bras du lampadaire vers +Z (la chaussée), le pied du mât à l'origine. Les couleurs du fichier sont celles de la texture (sRGB) : converties ici dans l'espace de travail de three.js.
import { BufferGeometry, Color, Float32BufferAttribute, SRGBColorSpace } from "three";
import models from "../../assets/mobilier.json" with { type: "json" };
/** La géométrie d'un modèle du fichier : positions, couleurs converties, normales de face (rendu à facettes). */
export function modelGeometry(model) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(model.positions, 3));
    const colors = [];
    const c = new Color();
    for (let i = 0; i < model.colors.length; i += 3) {
        c.setRGB(model.colors[i], model.colors[i + 1], model.colors[i + 2], SRGBColorSpace);
        colors.push(c.r, c.g, c.b);
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
}
const built = new Map();
/** Une copie du modèle `kind` (banc, poubelle, lampadaire, panneau), prête à être tournée et posée : chaque mobilier a la sienne. */
export function modelParts(kind) {
    if (!built.has(kind))
        built.set(kind, modelGeometry(models[kind]));
    return [built.get(kind).clone()];
}
export const MODEL_KINDS = Object.keys(models);
