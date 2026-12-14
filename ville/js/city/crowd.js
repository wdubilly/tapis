// La foule suit le marcheur (gen-11, APP-014) : la ville prévoit des figurants tout le long du parcours, mais seuls les plus proches
// sont dessinés, dans le plafond du profil. Une rue est vivante où qu'on soit, sans coûter plus cher qu'une seule rue.
import { createHeadway } from "./headway.js";
import { poseAt } from "./traffic-motion.js";
/** Au-delà, un figurant est trop petit pour compter ; il apparaît en grandissant sur FADE_IN_M. */
export const CROWD_RADIUS_M = 130;
const FADE_IN_M = 12;
/** Au-delà du plafond du profil, le dernier admis s'efface sur RANK_FADE_M avant celui qui ne l'est plus : personne ne disparaît d'un coup. */
export const RANK_FADE_M = 15;
/** Les `cap` premiers d'une liste triée par distance, chacun avec sa part de taille : 1, sauf en approchant de la limite du plafond. */
export function capped(near, cap) {
    const cut = near[cap]?.d ?? Infinity;
    return near.slice(0, cap).map((one) => ({ ...one, rank: Math.min(1, Math.max(0, (cut - one.d) / RANK_FADE_M)) }));
}
/** Un figurant prévu par tranche de parcours : le plafond du profil vaut pour ce que l'on voit, pas pour toute la boucle. */
export const poolCaps = (caps, lengthM) => {
    const times = Math.max(1, Math.ceil(lengthM / (2 * CROWD_RADIUS_M)));
    return { vehicles: caps.vehicles * times, pedestrians: caps.pedestrians * times };
};
/** Deux maillages d'une même image demandent la foule à quelques millisecondes près : elle n'est calculée qu'une fois. */
const SAME_FRAME_S = 0.004;
/** `at(t, user)` : par modèle, les figurants à dessiner et leur pose. */
export function createCrowd(agents, caps) {
    let last;
    const headway = createHeadway();
    return {
        at: (t, user) => {
            if (last && Math.abs(t - last.t) < SAME_FRAME_S && last.x === user.x && last.z === user.z)
                return last.byModel;
            const near = agents
                .map((agent) => { const pose = poseAt(agent, t - headway.lagOf(agent), user); return { agent, pose, d: Math.hypot(pose.x - user.x, pose.z - user.z) }; })
                .filter(({ pose, d }) => pose.grow > 0 && d < CROWD_RADIUS_M)
                .sort((a, b) => a.d - b.d);
            const onRoad = ({ agent }) => agent.lieu === "chaussee";
            // distance de sécurité : une voiture collée à une autre attend (headway.js)
            headway.step(near.filter(onRoad), last ? Math.min(0.25, Math.max(0, t - last.t)) : 0);
            const byModel = new Map();
            for (const one of [...capped(near.filter(onRoad), caps.vehicles), ...capped(near.filter((n) => !onRoad(n)), caps.pedestrians)])
                byModel.set(one.agent.model, [...(byModel.get(one.agent.model) ?? []), { ...one, grow: one.pose.grow * one.rank * Math.min(1, (CROWD_RADIUS_M - one.d) / FADE_IN_M) }]);
            last = { t, x: user.x, z: user.z, byModel };
            return byModel;
        },
    };
}
