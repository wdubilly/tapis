// Le rendu cartoon (APP-003) : un matériau toon à paliers de couleur et un motif de fenêtres dessiné par le shader,
// sans texture photo, sans modèle 3D et sans maillage en plus.
import { GROUND_DECL } from "./terrain.js";
import { DataTexture, MeshToonMaterial, NearestFilter, RedFormat } from "three";
import { skin } from "./skin.js";
/** Les paliers de lumière, du plus sombre au plus clair : l'ombre d'un mur ne glisse pas, elle passe d'un palier à l'autre. */
export const TOON_STEPS = [0.5, 0.7, 0.88, 1];
let gradient;
/** La rampe partagée par tous les matériaux toon : un seul objet pour toute la ville. */
export function toonGradient() {
    if (gradient === undefined) {
        gradient = new DataTexture(Uint8Array.from(TOON_STEPS, (step) => Math.round(step * 255)), TOON_STEPS.length, 1, RedFormat);
        gradient.minFilter = NearestFilter;
        gradient.magFilter = NearestFilter;
        gradient.needsUpdate = true;
    }
    return gradient;
}
/** La surface toon à paliers : celle de l'habillage stylisé (`skin.js`). */
export const toonSurface = (parameters) => new MeshToonMaterial({ ...parameters, gradientMap: toonGradient() });
/** Le matériau d'une surface de la ville, tel que le dessine l'habillage en cours (toon pour le style stylisé). */
export const toonMaterial = (parameters) => skin().surface(parameters);
/** Côté d'une case de façade, en mètres : une fenêtre par case. */
export const WINDOW_CELL_M = 3;
/** Part de teinte gardée dans une fenêtre : plus sombre que le mur, la couleur d'OpenStreetMap reste lisible. */
export const WINDOW_SHADE = 0.55;
/** Le shader de sommets passe la position et la normale locales : le motif suit le bâtiment, pas l'écran. */
const VERTEX_DECL = GROUND_DECL + "attribute float noWindows;\nvarying float vNoWindows;\nvarying vec3 vLocalPos;\nvarying vec3 vLocalNormal;\n#include <common>";
const VERTEX_SET = "#include <begin_vertex>\nvLocalPos = vec3(transformed.x, transformed.y - ground, transformed.z);\nvLocalNormal = objectNormal;\nvNoWindows = noWindows;";
const FRAGMENT_DECL = "uniform float uNight;\nvarying float vNoWindows;\nvarying vec3 vLocalPos;\nvarying vec3 vLocalNormal;\n#include <common>";
/** Part des fenêtres allumées la nuit, et leur lumière : un jaune chaud, qui ne dépend pas de l'éclairage de la scène. */
export const LIT_SHARE = 0.35;
const LIT_GLOW = "vec3(1.0, 0.78, 0.45)";
/** La nuit (1) ou le jour (0), partagé par tous les matériaux des façades : l'ambiance le règle (xr/ambience.js). */
export const NIGHT = { value: 0 };
/** Valeur de l'attribut `noWindows` d'une vitre dessinée par la façade détaillée qui s'allume la nuit. */
export const LIT_GLASS = 3;
/** Valeur d'une enseigne lumineuse (New York) : la nuit, elle brille de sa propre couleur. */
export const LIT_SIGN = 4;
/**
 * Sur un mur seulement (normale presque horizontale), au-dessus du rez-de-chaussée : une fenêtre au centre de chaque case.
 * Jamais là où la géométrie dessine ses propres fenêtres (attribut `noWindows`, façades détaillées et ajouts).
 */
const FRAGMENT_WINDOWS = `#include <color_fragment>
float litSign = step(${(LIT_SIGN - 0.5).toFixed(1)}, vNoWindows) * uNight;
float litWindow = step(${(LIT_GLASS - 0.5).toFixed(1)}, vNoWindows) * uNight - litSign;
if (vNoWindows < 0.5 && abs(vLocalNormal.y) < 0.5 && vLocalPos.y > ${WINDOW_CELL_M.toFixed(1)}) {
  float along = dot(vLocalPos.xz, vec2(-vLocalNormal.z, vLocalNormal.x)) / ${WINDOW_CELL_M.toFixed(1)};
  vec2 cell = vec2(fract(along), fract(vLocalPos.y / ${WINDOW_CELL_M.toFixed(1)}));
  if (cell.x > 0.25 && cell.x < 0.75 && cell.y > 0.3 && cell.y < 0.75) {
    diffuseColor.rgb *= ${WINDOW_SHADE.toFixed(2)};
    // Une fenêtre sur trois environ s'allume la nuit, toujours la même (tirée de sa case et de la façade).
    vec3 id = vec3(floor(along), floor(vLocalPos.y / ${WINDOW_CELL_M.toFixed(1)}), floor(dot(vLocalPos.xz, vLocalNormal.xz)));
    litWindow = step(fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453), ${LIT_SHARE.toFixed(2)}) * uNight;
  }
}`;
const FRAGMENT_GLOW = `#include <emissivemap_fragment>
totalEmissiveRadiance += litWindow * ${LIT_GLOW} + litSign * diffuseColor.rgb * 1.6;`;
/** Ajoute le motif de fenêtres au shader d'un matériau (appelé par three.js à la compilation). */
export function addWindows(shader) {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERTEX_DECL).replace("#include <begin_vertex>", VERTEX_SET);
    shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", FRAGMENT_DECL)
        .replace("#include <color_fragment>", FRAGMENT_WINDOWS)
        .replace("#include <emissivemap_fragment>", FRAGMENT_GLOW);
    shader.uniforms.uNight = NIGHT;
}
/** Le matériau des façades : toon, couleurs par sommet, fenêtres ; les faces reculent un peu pour laisser les contours visibles. */
export function buildingMaterial() {
    const material = toonMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    material.onBeforeCompile = addWindows;
    return material;
}
