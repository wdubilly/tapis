// Distance de sécurité entre véhicules : la circulation est calculée d'après l'heure, chaque voiture sur son trajet enchaîné de
// carrefour en carrefour, sans voir les autres ; deux trajets qui se rejoignent faisaient se cogner les voitures. À chaque image,
// une voiture qui en a une autre juste devant elle attend (son horloge s'arrête) jusqu'à ce que la voie se libère.
/** Une voiture devant, à moins de cette distance (mètres) et dans ce cône, fait attendre. */
export const HEADWAY_M = 7;
const CONE = 0.5;   // cos 60°
/** Une voiture qui arrive en face roule sur sa voie : on l'ignore. */
const ONCOMING = -0.3;
/** Au-delà de cette attente (secondes), la voiture repart quoi qu'il arrive : jamais de blocage à deux. */
export const MAX_WAIT_S = 8;
const dirOf = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
/** Les voitures (`{ agent, pose }`) qui doivent attendre : une autre juste devant, pas en face. */
export function blocked(cars) {
    const out = new Set();
    for (const a of cars) {
        const da = dirOf(a.pose.yaw);
        for (const b of cars) {
            if (a === b)
                continue;
            const [dx, dz] = [b.pose.x - a.pose.x, b.pose.z - a.pose.z];
            const d = Math.hypot(dx, dz);
            if (d === 0 || d > HEADWAY_M)
                continue;
            const db = dirOf(b.pose.yaw);
            if ((da.x * dx + da.z * dz) / d > CONE && da.x * db.x + da.z * db.z > ONCOMING) {
                out.add(a.agent);
                break;
            }
        }
    }
    return out;
}
/** Le retard de chaque voiture (secondes ôtées à son horloge) : `lagOf(agent)` ; `step(cars, dt)` après chaque image. */
export function createHeadway() {
    const lag = new Map(), waited = new Map();
    return {
        lagOf: (agent) => lag.get(agent) ?? 0,
        step: (cars, dt) => {
            const stop = blocked(cars);
            for (const { agent } of cars) {
                const w = stop.has(agent) ? (waited.get(agent) ?? 0) + dt : 0;
                waited.set(agent, w > MAX_WAIT_S ? -MAX_WAIT_S : w);   // trop attendu : repart, et ne réattend pas tout de suite
                if (w > 0 && w <= MAX_WAIT_S)
                    lag.set(agent, (lag.get(agent) ?? 0) + dt);
            }
        },
    };
}
