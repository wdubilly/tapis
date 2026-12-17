// Le coup d'œil sur le côté : en passant devant un repère (église, tour, fontaine…), le regard se tourne vers lui ; et de temps
// en temps, pendant la marche, vers un côté de la rue, un côté puis l'autre. Le regard tourne doucement, s'attarde puis revient
// devant. Rien tant qu'on est arrêté ni quand on a soi-même tourné la vue (pc/look.js).
/** Entre deux coups d'œil au hasard (secondes de marche), au hasard dans cet intervalle, toujours le même pour une même graine. */
export const GLANCE_EVERY_S = [35, 60];
/** Durée d'un coup d'œil : le regard tourne, reste (plus longtemps sur un repère), puis revient (secondes). */
export const GLANCE_TURN_S = 1.6;
export const GLANCE_HOLD_S = 2.4;
export const LANDMARK_HOLD_S = 3.5;
/** Jusqu'où le regard tourne au hasard (radians, environ 35°) ; vers un repère, au plus 70°. */
export const GLANCE_RAD = 0.6;
export const MAX_LANDMARK_RAD = 1.2;
/** Un repère regardé : à moins de cette distance (m), et de côté (ni droit devant, ni derrière). */
export const LANDMARK_NEAR_M = 45;
export const SIDE_RAD = [0.45, 1.6];
/** En dessous de cette vitesse (m/s), on n'est pas en train de marcher. */
export const WALKING_MS = 0.3;
const smooth = (x) => x * x * (3 - 2 * x);
/**
 * Le repère le plus proche à côté du marcheur, en `at` (coordonnées de la ville), la ville tournée de `angle` (souq.js,
 * placeOnRoute) : son rang dans `spots` et l'angle à ajouter au regard pour le voir (positif à gauche) ; `null` s'il n'y en a pas.
 */
export function besideYaw(spots, at, angle) {
    let best = null;
    for (const [key, s] of spots.entries()) {
        const [dx, dz] = [s.x - at.x, s.z - at.z], far = Math.hypot(dx, dz);
        const x = dx * Math.cos(angle) + dz * Math.sin(angle), z = -dx * Math.sin(angle) + dz * Math.cos(angle);
        const yaw = Math.atan2(-x, -z);
        if (far <= LANDMARK_NEAR_M && Math.abs(yaw) >= SIDE_RAD[0] && Math.abs(yaw) <= SIDE_RAD[1] && (!best || far < best.far))
            best = { key, yaw, far };
    }
    return best && { key: best.key, yaw: best.yaw };
}
/** `at(dt, speed, beside, blocked)` : l'angle à ajouter au cap (radians, positif à gauche), après `dt` s à `speed` m/s ; `beside` : besideYaw ;
 * `blocked(yaw)` : vrai si un mur est tout près dans cette direction (wallInView) : le coup d'œil est alors abandonné. */
export function createGlance(seed = 1) {
    let rnd = seed, wait = 0, age = -1, side = 1, aim = GLANCE_RAD, hold = GLANCE_HOLD_S;
    const seen = new Set();
    const next = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    const pause = () => GLANCE_EVERY_S[0] + next() * (GLANCE_EVERY_S[1] - GLANCE_EVERY_S[0]);
    wait = pause();
    return {
        at(dt, speed, beside = null, blocked = () => false) {
            if (age < 0) {
                if (speed < WALKING_MS) return 0;
                if (beside && !seen.has(beside.key)) {
                    seen.add(beside.key);
                    const towards = Math.max(-MAX_LANDMARK_RAD, Math.min(MAX_LANDMARK_RAD, beside.yaw));
                    // Un repère caché par le mur d'une ruelle : on ne se tourne pas vers le mur.
                    if (blocked(towards)) return 0;
                    [aim, hold, age] = [towards, LANDMARK_HOLD_S, 0];
                } else {
                    wait -= dt;
                    if (wait > 0) return 0;
                    side = -side;
                    if (blocked(-side * GLANCE_RAD)) { wait = pause(); return 0; }
                    [aim, hold, age] = [-side * GLANCE_RAD, GLANCE_HOLD_S, 0];
                }
            }
            age += dt;
            const total = 2 * GLANCE_TURN_S + hold;
            if (age >= total) { age = -1; wait = pause(); return 0; }
            const k = age < GLANCE_TURN_S ? age / GLANCE_TURN_S : age < GLANCE_TURN_S + hold ? 1 : (total - age) / GLANCE_TURN_S;
            return aim * smooth(k);
        },
    };
}
/** Jusqu'où (m) un mur dans la direction du regard rend le coup d'œil inutile, et le pas des points essayés le long du regard. */
export const GLANCE_CLEAR_M = 4;
const PROBE_STEP_M = 0.8;
/**
 * Vrai si, du point `at` de la ville tournée de `angle`, le regard tourné de `yaw` (positif à gauche, comme besideYaw) rencontre
 * un bâtiment à moins de GLANCE_CLEAR_M : `inside(p)` dit si un point de la ville est dans un bâtiment.
 */
export function wallInView(inside, at, angle, yaw) {
    const [x, z] = [-Math.sin(yaw), -Math.cos(yaw)];
    const [dx, dz] = [x * Math.cos(angle) - z * Math.sin(angle), x * Math.sin(angle) + z * Math.cos(angle)];
    for (let d = PROBE_STEP_M; d <= GLANCE_CLEAR_M; d += PROBE_STEP_M)
        if (inside({ x: at.x + dx * d, z: at.z + dz * d }))
            return true;
    return false;
}
