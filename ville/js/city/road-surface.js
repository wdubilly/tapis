import { GROUND_DECL } from "./terrain.js";
import { toonMaterial } from "./toon.js";
/** Le code de chaque revêtement dans l'attribut `surfaceKind` ; -1 : bordures et marquages, sans grain. */
export const SURFACE_ID = { asphalt: 0, pave: 1, terre: 2 };
export const NO_GRAIN = -1;
/** Côté d'un pavé, en mètres. */
export const COBBLE_M = 0.3;
/** Côté d'une dalle de trottoir, et hauteur des trottoirs (dessus des bordures) où elles se dessinent. */
export const SLAB_M = 0.6;
export const SLAB_FROM_M = 0.1;
export const SLAB_TO_M = 0.2;
/**
 * Dalles des trottoirs : leurs joints défilent sous les pieds, seul repère de mouvement au milieu d'une grande place (Erevan).
 * Sur le dessus seulement (hauteur constante : pas les bords verticaux), estompées au loin ; gardées en profil « performance ».
 */
const slabs = `if (vSurfaceKind < -0.5 && vHeight > ${SLAB_FROM_M.toFixed(2)} && vHeight < ${SLAB_TO_M.toFixed(2)} && fwidth(vHeight) < 0.002) {
  float slabFoot = fwidth(vGround.x) + fwidth(vGround.y);
  float slabNear = 1.0 - smoothstep(${(SLAB_M / 4).toFixed(2)}, ${SLAB_M.toFixed(2)}, slabFoot);
  vec2 s = fract(vGround / ${SLAB_M.toFixed(2)});
  float slabJoint = max(step(s.x, 0.05), step(s.y, 0.05));
  diffuseColor.rgb *= 1.0 - 0.22 * slabJoint * slabNear;
}`;
const VERTEX_DECL = GROUND_DECL + "attribute float surfaceKind;\nvarying float vSurfaceKind;\nvarying vec2 vGround;\nvarying float vHeight;\n#include <common>";
const VERTEX_SET = "#include <begin_vertex>\nvSurfaceKind = surfaceKind;\nvGround = transformed.xz;\nvHeight = transformed.y - ground;";
const FRAGMENT_DECL = "varying float vSurfaceKind;\nvarying vec2 vGround;\nvarying float vHeight;\n#include <common>";
/** Le détail s'efface avec la distance (fwidth) : pas de moiré, et le profil « performance » le coupe tout à fait. */
const grain = (detail) => `#include <color_fragment>
${slabs}
${detail ? `if (vSurfaceKind > -0.5) {
  float footprint = fwidth(vGround.x) + fwidth(vGround.y);
  float near = 1.0 - smoothstep(${COBBLE_M.toFixed(2)}, ${(COBBLE_M * 3).toFixed(2)}, footprint);
  if (vSurfaceKind > 0.5 && vSurfaceKind < 1.5) {
    vec2 p = vGround / ${COBBLE_M.toFixed(2)};
    p.x += floor(p.y) * 0.5;
    vec2 f = fract(p);
    float joint = max(step(f.x, 0.1), step(f.y, 0.1));
    diffuseColor.rgb *= 1.0 - 0.3 * joint * near;
  } else {
    vec2 q = floor(vGround * 6.0);
    float h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
    float spread = vSurfaceKind > 1.5 ? 0.22 : 0.1;
    diffuseColor.rgb *= 1.0 + spread * (h - 0.5) * near;
  }
}` : ""}`;
/** Ajoute le grain au shader d'un matériau (appelé par three.js à la compilation). */
export function addGrain(shader, detail = true) {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERTEX_DECL).replace("#include <begin_vertex>", VERTEX_SET);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", FRAGMENT_DECL).replace("#include <color_fragment>", grain(detail));
}
/** Le matériau des voies : toon, couleurs par sommet, grain du revêtement ; `detail` faux (profil « performance ») : aplat. */
export function roadMaterial(detail, extra = {}) {
    const material = toonMaterial({ vertexColors: true, ...extra });
    material.onBeforeCompile = (shader) => { addGrain(shader, detail); };
    return material;
}
