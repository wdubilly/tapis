// Les ombres portées (gen-13, APP-006), des profils « équilibré » et « qualité » : le soleil éclaire un carré autour du marcheur. Le soleil est
// accroché à la ville : quand la rue tourne sous les pieds, lumière et ombres tournent avec elle.
import { DirectionalLight, Mesh, PCFShadowMap } from "three";
import { SHADOWED } from "./weather.js";
export const SHADOW_HALF_M = 45;
/** Côté de la carte d'ombre par défaut ; un profil plus léger en demande une plus petite. */
export const MAP_PX = 2048;
/** Flou du bord des ombres, en texels de la carte d'ombre. */
export const SOFT_PX = 3;
const SUN_DISTANCE_M = 120;
const RECEIVERS = ["sol", "voies", "verdure", "batiments"];
const sunOf = (scene) => scene.getObjectsByProperty("isDirectionalLight", true)[0] ?? new DirectionalLight();
/** Allume les ombres de la scène et du moteur de rendu, sur une carte de `mapPx` pixels de côté. */
export function castShadows(scene, renderer, mapPx = MAP_PX) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    const sun = sunOf(scene);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mapPx, mapPx);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.06;
    sun.shadow.radius = SOFT_PX;   // bords d'ombre adoucis (le filtrage PCF les étale sur quelques texels)
    Object.assign(sun.shadow.camera, { left: -SHADOW_HALF_M, right: SHADOW_HALF_M, top: SHADOW_HALF_M, bottom: -SHADOW_HALF_M, near: 1, far: 2 * SUN_DISTANCE_M });
    for (const [names, flag] of [[SHADOWED, "castShadow"], [RECEIVERS, "receiveShadow"]])
        for (const name of names)
            scene.getObjectByName(name)?.traverse((o) => { if (o instanceof Mesh) o[flag] = true; });
}
/** Oriente le soleil pour une ville tournée de `angle` (radians) : sa direction `sun` est donnée pour la ville au nord. */
export function aimSun(scene, sun, angle) {
    const length = Math.hypot(sun.x, sun.y, sun.z);
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    sunOf(scene).position.set(sun.x * c + sun.z * s, sun.y, -sun.x * s + sun.z * c).multiplyScalar(SUN_DISTANCE_M / length);
}
