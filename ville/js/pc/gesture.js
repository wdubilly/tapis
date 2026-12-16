// Les petits gestes du personnage : de temps en temps il tourne la tête vers toi, te fait signe de venir ou te salue ; arrêté, il t'invite
// à repartir. Calculs seulement (le maillage est dans walker.js) : un geste dure quelques secondes, avec une entrée et une sortie douces.
import { STILL_MS } from "./gait.js";
/** Durée de chaque geste, en secondes. */
export const DURATION = { regard: 2.4, invite: 3.6, salut: 2.8 };
/** Les gestes de la marche, dans l'ordre. */
export const CYCLE = ["regard", "invite", "salut", "regard", "invite"];
/** Le premier geste après le départ, puis l'écart entre deux gestes (secondes). */
export const FIRST_S = 8, EVERY_S = 18;
/** Arrêté depuis ce temps, le personnage t'invite à repartir ; deux gestes sont toujours séparés d'au moins MIN_GAP_S. */
export const STOP_S = 3, MIN_GAP_S = 6;
/** La tête se tourne jusqu'à cet angle (radians) pour te regarder par-dessus l'épaule. */
export const HEAD_BACK = 2;
export const createGestures = () => ({ kind: null, at: 0, n: 0, next: FIRST_S, last: -Infinity, still: 0 });
/** Fait avancer les gestes de `dt` secondes à l'instant `now` ; rend `{ kind, e }` : le geste en cours (ou null) et son intensité de 0 à 1. */
export function stepGestures(g, now, dt, speedMs) {
    g.still = speedMs < STILL_MS ? g.still + dt : 0;
    if (!g.kind && now - g.last >= MIN_GAP_S) {
        if (g.still >= STOP_S)
            Object.assign(g, { kind: "invite", at: now });
        else if (now >= g.next)
            Object.assign(g, { kind: CYCLE[g.n++ % CYCLE.length], at: now });
    }
    if (!g.kind)
        return { kind: null, e: 0 };
    const p = (now - g.at) / DURATION[g.kind];
    if (p >= 1) {
        Object.assign(g, { kind: null, last: now, next: now + EVERY_S, still: 0 });
        return { kind: null, e: 0 };
    }
    return { kind: g.kind, e: Math.min(1, Math.sin(Math.PI * p) * 1.6) };
}
/** L'angle de la tête (radians, négatif : par-dessus l'épaule droite) : le regard vers toi, ou un léger balayage au repos. */
export const headYaw = (gesture, now) => -HEAD_BACK * gesture.e + Math.sin(now * 0.6) * 0.12 * (1 - gesture.e);
/** Le bras droit : épaule (avant `x`, côté `z`) et coude, en radians. « invite » : la main devant, qui fait signe ; « salut » : le bras levé qui salue. */
export function armGesture(gesture, now) {
    const { kind, e } = gesture;
    if (kind === "invite")
        return { x: 1.9 * e, z: 0, elbow: e * (0.9 + 0.7 * Math.sin(now * 9)) };
    if (kind === "salut")
        return { x: 0, z: 2.6 * e, elbow: e * 0.4 * Math.sin(now * 10) };
    return { x: 0, z: 0, elbow: 0 };
}
