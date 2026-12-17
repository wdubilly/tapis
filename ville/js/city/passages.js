// Les passages sous les bâtiments : là où le parcours traverse une emprise (ruelle couverte du souk, porte d'un fort, porche), le
// shader ouvre le mur sur la largeur du chemin, au lieu de laisser le marcheur entrer dans un mur plein. La règle lit le parcours et
// les emprises ; la géométrie des bâtiments, leurs façades et leurs matériaux restent les mêmes.
import { GROUND_DECL } from "./terrain.js";
import { Vector4 } from "three";
import { pointAt } from "../route/path.js";
import { footprintOf, nearBuilding } from "./lamp-rule.js";
/** Demi-largeur et hauteur de l'ouverture, en mètres. */
export const PASSAGE_HALF_WIDTH_M = 2;
export const PASSAGE_HEIGHT_M = 3.4;
/** Plafond de passages d'une ville (le shader les essaie tous) et longueur d'un tronçon droit. */
export const MAX_PASSAGES = 48;
const STEP_M = 2;
const PIECE_M = 12;
/** Les tronçons du parcours qui traversent un bâtiment plein (une cour n'en est pas un), débordant un peu de chaque mur. */
export function routePassages(buildings, route) {
    const solids = buildings.map((b) => ({ own: [footprintOf(b)], holes: (b.holes ?? []).map((ring) => footprintOf({ footprint: ring })) }));
    const inside = (p) => solids.some((s) => nearBuilding(p, s.own, 0.5) && !nearBuilding(p, s.holes, -0.5));
    const pieces = [];
    let from;
    for (let m = 0; m <= route.lengthM + STEP_M; m += STEP_M) {
        const within = m <= route.lengthM && inside(pointAt(route, m));
        if (within && from === undefined)
            from = m;
        if (from !== undefined && (!within || m - from >= PIECE_M)) {
            const [a, b] = [pointAt(route, Math.max(0, from - STEP_M)), pointAt(route, Math.min(route.lengthM, m))];
            pieces.push(new Vector4(a.x, a.z, b.x, b.z));
            from = within ? m : undefined;
        }
    }
    return pieces.slice(0, MAX_PASSAGES);
}
const VERTEX_DECL = `${GROUND_DECL}varying vec3 vPassage;\n#include <common>`;
const VERTEX_SET = "#include <begin_vertex>\nvPassage = vec3(transformed.x, transformed.y - ground, transformed.z);";
const fragmentDecl = (count) => `uniform vec4 passages[${String(count)}];\nvarying vec3 vPassage;\n#include <common>`;
const fragmentSet = (count) => `if (vPassage.y < ${PASSAGE_HEIGHT_M.toFixed(1)}) {
  for (int i = 0; i < ${String(count)}; i++) {
    vec2 along = passages[i].zw - passages[i].xy;
    vec2 rel = vPassage.xz - passages[i].xy;
    float t = clamp(dot(rel, along) / max(dot(along, along), 0.01), 0.0, 1.0);
    if (length(rel - along * t) < ${PASSAGE_HALF_WIDTH_M.toFixed(1)}) discard;
  }
}
#include <color_fragment>`;
/** Ouvre les passages dans un matériau de la ville, par-dessus ce que son shader fait déjà ; sans passage, rien ne change. */
export function openPassages(material, passages) {
    if (passages.length === 0)
        return material;
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        shader.uniforms.passages = { value: passages };
        shader.vertexShader = shader.vertexShader.replace("#include <common>", VERTEX_DECL).replace("#include <begin_vertex>", VERTEX_SET);
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", fragmentDecl(passages.length)).replace("#include <color_fragment>", fragmentSet(passages.length));
    };
    // Le nombre de passages est écrit dans le shader : deux villes ne partagent pas le même programme.
    const key = before.toString();
    material.customProgramCacheKey = () => `${key}|passages ${String(passages.length)}`;
    return material;
}
