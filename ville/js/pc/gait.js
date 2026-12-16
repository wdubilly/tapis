// La marche d'un personnage vu de derrière : pas, balancement des bras et des jambes, et place de la caméra derrière lui.
// Calculs seulement (le maillage est dans walker.js) : le rythme suit la vitesse du tapis, à l'arrêt le personnage se tient droit.
/** Longueur d'un pas, en mètres : une foulée complète (deux pas) dure donc 2 × STRIDE_M de chemin. */
export const STRIDE_M = 0.72;
/** Sous cette vitesse (m/s), le personnage est à l'arrêt ; au-dessus de FULL_MS la marche est à pleine amplitude. */
export const STILL_MS = 0.1, FULL_MS = 1.4;
/** Amplitude maximale du balancement, en radians, jambes et bras (les bras vont à contre-temps des jambes). */
export const LEG_SWING = 0.55, ARM_SWING = 0.5, KNEE_BEND = 0.9;
/** Caméra : derrière le personnage, un peu au-dessus, regardant à hauteur de sa taille ; plus près d'un chien, qui est plus bas. */
export const RIGS = { humain: { back: 2.8, up: 1.9, aim: 1.1 }, chien: { back: 1.9, up: 1.0, aim: 0.35 } };
export const BACK_M = RIGS.humain.back, UP_M = RIGS.humain.up, AIM_M = RIGS.humain.aim;
/** Temps de lissage de la vitesse tirée de la distance, en secondes. */
const SMOOTH_S = 0.3;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** La vitesse lissée (m/s) après avoir avancé de `moved` mètres en `dt` secondes ; `v` est la précédente. */
export const smoothSpeed = (v, moved, dt) => (dt > 0 ? v + (Math.max(0, moved) / dt - v) * clamp01(dt / SMOOTH_S) : v);
/** La phase de marche (en tours) après `dt` secondes à la vitesse `speedMs` : un tour = une foulée de deux pas. */
export const advance = (phase, speedMs, dt) => (phase + (speedMs / (2 * STRIDE_M)) * dt) % 1;
/** Le balancement à la phase donnée : angles des jambes et des bras (radians), rebond et inclinaison du buste. */
export function swing(phase, speedMs, gradePct = 0) {
    const amp = clamp01((speedMs - STILL_MS) / (FULL_MS - STILL_MS)) * Math.min(1.6, Math.max(0.4, speedMs / FULL_MS));
    const s = Math.sin(phase * 2 * Math.PI);
    return {
        legL: s * LEG_SWING * amp, legR: -s * LEG_SWING * amp,
        armL: -s * ARM_SWING * amp, armR: s * ARM_SWING * amp,
        bob: Math.abs(s) * 0.035 * amp,
        lean: 0.03 * amp + Math.min(0.25, Math.max(0, gradePct) * 0.012),
        // les genoux plient quand la jambe passe vers l'avant ; les coudes, un peu, bras en avant
        kneeL: KNEE_BEND * amp * Math.max(0, Math.cos(phase * 2 * Math.PI)), kneeR: KNEE_BEND * amp * Math.max(0, -Math.cos(phase * 2 * Math.PI)),
        elbowL: 0.2 + 0.5 * Math.max(0, -s) * amp, elbowR: 0.2 + 0.5 * Math.max(0, s) * amp,
    };
}
/** Où poser la caméra pour regarder le personnage (en 0, 0, 0) depuis derrière, quand l'utilisateur a tourné de `yawRad`. */
export function followRig(yawRad, kind = "humain") {
    const { back, up, aim } = RIGS[kind];
    return {
        x: Math.sin(yawRad) * back, y: up, z: Math.cos(yawRad) * back,
        pitchRad: -Math.atan2(up - aim, back),   // regard un peu vers le bas, vers le personnage
    };
}
