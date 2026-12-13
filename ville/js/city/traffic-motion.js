import { headingAt, pointAt } from "../route/path.js";
import { travelledAt } from "./traffic-signals.js";
/**
 * À moins de KEEP_OUT_M de la position de marche, un figurant est retiré de l'image : juste assez pour qu'un passant ne
 * traverse pas l'utilisateur (sur écran ; le casque gardait 10 m, ce qui faisait fondre voitures et passants sous ses yeux).
 */
export const KEEP_OUT_M = 1.2;
/** Il grandit ou rapetisse sur FADE_M au bout de son trajet (s'il n'est pas en boucle), et sur NEAR_FADE_M en approchant de KEEP_OUT_M. */
export const FADE_M = 4;
export const NEAR_FADE_M = 1;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** La pose d'un figurant `timeS` secondes après le chargement, l'utilisateur étant en `user` (repère de la ville). */
export function poseAt(agent, timeS, user) {
    const { path } = agent;
    // Une voiture qui a des feux sur son trajet les respecte (traffic-signals.js) ; les autres roulent sans s'arrêter.
    const gone = agent.stops?.length > 0 ? travelledAt(agent, timeS) : agent.startM + agent.speedMs * timeS;
    const travelled = ((gone % path.lengthM) + path.lengthM) % path.lengthM;
    const along = agent.reverse ? path.lengthM - travelled : travelled;
    const at = pointAt(path, along);
    const heading = headingAt(path, along);
    const sign = agent.reverse ? -1 : 1;
    const nearUser = Math.hypot(at.x - user.x, at.z - user.z) - KEEP_OUT_M;
    return {
        x: at.x,
        z: at.z,
        yaw: Math.atan2(sign * heading.x, sign * heading.z),
        // Un trajet en boucle n'a pas de bout : rien ne rapetisse à sa jonction.
        grow: clamp01(Math.min(path.loop ? Infinity : Math.min(travelled, path.lengthM - travelled) / FADE_M, nearUser / NEAR_FADE_M)),
    };
}
