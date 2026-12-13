// La marche des piétons (gen-11, APP-014) : jambes et bras balancés par le shader, d'après la distance parcourue par chaque figurant.
// Pas de squelette : chaque sommet sait s'il est d'une jambe ou d'un bras (lu une fois de la forme du modèle), l'instance donne sa foulée.
import { Float32BufferAttribute, InstancedBufferAttribute } from "three";
import { toonMaterial } from "./toon.js";
/** Longueur d'un cycle (deux pas), en mètres. */
export const STRIDE_M = 1.4;
/** Balancement des jambes et des bras, en radians. */
const SWING_RAD = 0.55;
/** La hanche et l'épaule, en part de la hauteur du modèle ; un bras est plus loin de l'axe que le buste, en part de la demi-largeur. */
const HIP = 0.3;
const SHOULDER = 0.48;
const ARM_SIDE = 0.56;
/** Le membre d'un sommet : signe et force du balancement, hauteur du pivot ; un bras va à l'opposé de la jambe du même côté. */
export function limbOf(x, y, size) {
    const side = Math.sign(x);
    if (Math.abs(x) > (ARM_SIDE * size.x) / 2 && y < SHOULDER * size.y)
        return [-side * 0.7, SHOULDER * size.y];
    return y < HIP * size.y ? [side, HIP * size.y] : [0, 0];
}
const VERTEX_DECL = "attribute vec2 limb;\nattribute float stride;\n#include <common>";
const VERTEX_SET = `#include <begin_vertex>
float swing = limb.x * ${SWING_RAD.toFixed(2)} * sin(stride);
float reach = max(0.0, limb.y - transformed.y) * step(0.01, abs(limb.x));
transformed.z += reach * sin(swing);
transformed.y += reach * (1.0 - cos(swing));`;
export function addWalk(shader) {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", VERTEX_DECL).replace("#include <begin_vertex>", VERTEX_SET);
}
/** Prépare la géométrie d'un piéton pour `count` instances ; rend le matériau et de quoi régler la foulée de chacune. */
export function walker(model, count) {
    const { geometry, size } = model;
    const p = geometry.getAttribute("position");
    geometry.setAttribute("limb", new Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => limbOf(p.getX(i), p.getY(i), size)).flat(), 2));
    const stride = new InstancedBufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute("stride", stride);
    const material = toonMaterial({ vertexColors: true });
    material.onBeforeCompile = addWalk;
    return {
        material,
        step: (i, walkedM) => {
            stride.setX(i, ((walkedM / STRIDE_M) % 1) * 2 * Math.PI);
            stride.needsUpdate = true;
        },
    };
}
