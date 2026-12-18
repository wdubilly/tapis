// Les oiseaux de la ville : des vols en V qui tournent haut au-dessus du marcheur, des mouettes qui planent plus bas en bord de
// mer, des pigeons qui picorent le long du parcours et s'envolent quand on approche. Combien, et lesquels, vient de la recette
// de la région (`faune`) : aucun nom de ville dans le code. Ici les règles (nombre, trajectoires, battements) ; sky-life.js dessine.
import { BufferGeometry, Float32BufferAttribute } from "three";
/** Ce que porte une région sans recette `faune` : deux vols, quelques pigeons, un avion de temps en temps, pas de mouettes. */
export const DEFAULT_FAUNA = { vols: 2, mouettes: 0, pigeons: 1, avions: 1 };
export const MAX_FAUNA = 4;
/** La recette `faune` lue : des nombres de 0 à MAX_FAUNA, les manquants par défaut ; sinon undefined. */
export function readFauna(v) {
    if (typeof v !== "object" || v === null || Array.isArray(v))
        return undefined;
    const fine = Object.entries(v).every(([k, n]) => k in DEFAULT_FAUNA && Number.isInteger(n) && n >= 0 && n <= MAX_FAUNA);
    return fine ? { ...DEFAULT_FAUNA, ...v } : undefined;
}
/** Un oiseau vu de loin, tourné vers +z : un corps (dessus et quille, visible de côté) et deux ailes en V, pointes en l'air ; écraser y fait battre les ailes. */
export function birdGeometry() {
    const p = [
        0, 0, 0.3, -0.06, 0, -0.25, 0.06, 0, -0.25, // corps
        0, 0, 0.3, 0, -0.14, 0, 0, 0, -0.25, // quille : le corps vu de côté
        0, 0, 0.12, 0, 0, -0.1, -0.5, 0.18, -0.08, // aile gauche
        0, 0, 0.12, 0.5, 0.18, -0.08, 0, 0, -0.1, // aile droite
    ];
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
}
/** Oiseaux par vol, en V derrière le premier. */
export const FLOCK_SIZE = 7;
export const GULLS_PER_UNIT = 3;
export const PIGEONS_PER_GROUP = 4;
/** Les ailes à un instant : battement rapide (`hz`), entrecoupé de glissades où elles restent levées. */
export function wingsAt(t, hz, glide, offset) {
    return Math.sin(t * 0.4 + offset) > glide ? 0.45 : Math.cos(2 * Math.PI * hz * t + offset);
}
/** La caméra regarde toujours vers -z (la ville tourne autour d'elle) : les vols et les mouettes tournent devant le marcheur, pas derrière lui. */
export const FLOCK_AHEAD_M = 170;
export const GULLS_AHEAD_M = 60;
/** Le cap d'un objet qui suit le cercle de rayon `r` dans le sens `dir` à l'angle `a` : vers +z quand cap = 0. */
const headingOnCircle = (a, dir) => Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
/**
 * Les oiseaux d'un vol `f` à l'instant `t` : position, cap et battement de chacun. Le vol tourne en rond autour du marcheur
 * (rayon et hauteur grandissent d'un vol à l'autre), le V suit le premier, chacun bat des ailes à son rythme.
 */
export function flockAt(f, t) {
    const r = 70 + 35 * f, h = 32 + 12 * f, dir = f % 2 ? -1 : 1, a = f * 2.1 + (dir * t * 11) / r;
    const lead = { x: r * Math.cos(a), y: h + 4 * Math.sin(t * 0.3 + f), z: r * Math.sin(a) - FLOCK_AHEAD_M }, yaw = headingOnCircle(a, dir);
    return Array.from({ length: FLOCK_SIZE }, (_, k) => {
        const rank = Math.ceil(k / 2), side = k === 0 ? 0 : k % 2 ? -1 : 1, back = -2.4 * rank, lateral = 2.1 * rank * side;
        return {
            x: lead.x + Math.sin(yaw) * back + Math.cos(yaw) * lateral, y: lead.y + 0.3 * rank, z: lead.z + Math.cos(yaw) * back - Math.sin(yaw) * lateral,
            yaw, wings: wingsAt(t, 2.6, 0.5, k * 0.7 + f), span: 2.2,   // plus grands que nature : vus de loin, sur un téléphone
        };
    });
}
/** La mouette `i` : un grand cercle lent, plus bas que les vols, presque toujours en vol plané. */
export function gullAt(i, t) {
    const r = 18 + 9 * i, dir = i % 2 ? 1 : -1, a = i * 1.7 + (dir * t * 7) / r;
    return { x: r * Math.cos(a), y: 14 + 4 * (i % 3) + 2 * Math.sin(t * 0.5 + i), z: r * Math.sin(a) - GULLS_AHEAD_M, yaw: headingOnCircle(a, dir), wings: wingsAt(t, 1.6, -0.2, i), span: 1.9 };
}
/** Un groupe de pigeons attend à TAKE_OFF_M du marcheur, puis s'envole FLIGHT_S secondes avant de reparaître plus loin. */
export const TAKE_OFF_M = 7;
export const FLIGHT_S = 6;
const AHEAD_M = [15, 45];
/** Un nouveau groupe de pigeons, posé devant le marcheur (en `walkedM`), à `spotM` mètres du départ, sur le côté `side`. */
export function pigeonGroup(slot, walkedM, random) {
    return { slot, spotM: walkedM + AHEAD_M[0] + slot * 30 + random() * (AHEAD_M[1] - AHEAD_M[0]), side: random() < 0.5 ? -1 : 1, lift: null };
}
/** Fait avancer le groupe : il s'envole quand on approche, reparaît devant une fois parti assez longtemps. */
export function stepPigeons(group, walkedM, t, random) {
    if (group.lift === null && walkedM >= group.spotM - TAKE_OFF_M)
        return { ...group, lift: t };
    if (group.lift !== null && t - group.lift > FLIGHT_S)
        return pigeonGroup(group.slot, walkedM, random);
    return group;
}
/** Le pigeon `k` du groupe, autour de son point (`at` sur le parcours, `across` sa normale) : il picore au sol, ou il s'envole. */
export function pigeonAt(group, k, at, across, ground, t) {
    const dx = ((k * 37) % 7) * 0.22 - 0.6, dz = ((k * 53) % 5) * 0.25 - 0.5, off = group.side * (3.2 + 0.4 * k);
    const x = at.x + across.x * off + dx, z = at.z + across.z * off + dz;
    if (group.lift === null) {
        const peck = Math.max(0, Math.sin(t * 5 + k * 1.9)) * 0.04;
        return { x, y: ground(x, z) + 0.16 - peck, z, yaw: k * 1.3 + 0.4 * Math.sin(t * 0.7 + k), wings: 2.2, span: 0.55 };   // posé : étiré en hauteur, une petite silhouette dressée
    }
    const s = t - group.lift, away = group.side * (4 + 2 * k);
    return { x: x + across.x * away * s * 0.6, y: ground(x, z) + 0.12 + s * (2.5 + 0.3 * k), z: z + across.z * away * s * 0.6, yaw: Math.atan2(across.x * group.side, across.z * group.side), wings: wingsAt(t, 6, 2, k), span: 0.7 };
}
