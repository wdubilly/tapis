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
/** Un piéton qui approche s'écarte de SIDESTEP_M au plus (moins si un mur est trop près : `agent.room`) sur le côté où il est déjà, progressivement de STEP_FROM_M à STEP_FULL_M :
 *  on le croise au lieu de le traverser, et il ne bouche plus la vue droit devant. */
export const SIDESTEP_M = 1.1, STEP_FROM_M = 9, STEP_FULL_M = 4;
/** Sous cet écart latéral (mètres), le côté d'un piéton ne dépend plus de la position exacte de l'utilisateur : il garde celui qui lui est propre.
 *  Sans cela, l'utilisateur qui marche dans l'axe d'un piéton le voyait passer de droite à gauche à chaque petit écart. */
export const SIDE_DEAD_M = 0.5;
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
    const d = Math.hypot(at.x - user.x, at.z - user.z), nx = heading.z, nz = -heading.x;   // normale au trajet
    const step = agent.lieu === "chaussee" ? 0 : Math.min(SIDESTEP_M, agent.room ?? SIDESTEP_M) * clamp01((STEP_FROM_M - d) / (STEP_FROM_M - STEP_FULL_M));
    // Le côté : celui où le piéton est déjà par rapport à l'utilisateur ; dans l'axe (écart sous SIDE_DEAD_M), son côté propre, fondu en continu.
    const lateral = nx * (at.x - user.x) + nz * (at.z - user.z), own = Math.floor(agent.startM) % 2 === 0 ? 1 : -1;
    const w = Math.min(1, Math.abs(lateral) / SIDE_DEAD_M), side = w * (lateral < 0 ? -1 : 1) + (1 - w) * own;
    const x = at.x + side * step * nx, z = at.z + side * step * nz;
    const nearUser = Math.hypot(x - user.x, z - user.z) - KEEP_OUT_M;
    return {
        x,
        z,
        yaw: Math.atan2(sign * heading.x, sign * heading.z),
        // Un trajet en boucle n'a pas de bout : rien ne rapetisse à sa jonction.
        grow: clamp01(Math.min(path.loop ? Infinity : Math.min(travelled, path.lengthM - travelled) / FADE_M, nearUser / NEAR_FADE_M)),
    };
}
