// Une marche continue : la séance donne la distance une fois par seconde, l'écran se dessine trente à soixante fois. Entre deux
// mesures, la ville avance à la vitesse mesurée ; aux angles, le regard tourne peu à peu au lieu de pivoter d'un bloc.
import { headingAt } from "../route/path.js";
/** Au-delà, ce n'est plus un pas mais un saut (reprise d'une séance) : la ville s'y place aussitôt. */
export const JUMP_M = 15;
/** En arrière, seul un vrai retour compte : la ville qui a pris de l'avance sur un compteur en retard ne recule jamais
 *  (sinon elle bouclait sur quinze mètres). Plus que 40 s d'avance à 12 km/h. */
export const BACK_JUMP_M = 150;
/** Sans nouvelle mesure depuis ce temps, le marcheur est arrêté. */
export const STALE_S = 2.5;
/** Vitesse du tapis connue : la ville avance jusqu'à ce temps sans nouveau palier de distance (un palier de dix mètres à 1 km/h). */
export const PALIER_S = 40;
/** Temps de rattrapage d'un écart de distance, et de rotation vers le nouveau cap, en secondes. */
const CATCH_UP_S = 1.2;
const TURN_S = 0.6;
const ease = (dt, seconds) => 1 - Math.exp(-dt / seconds);
const angleOf = ({ x, z }) => Math.atan2(x, -z);
/** `target(d, t)` : une mesure ; `at(t)` : la distance et le cap (radians) à dessiner, t en secondes. */
export function createGlide(route) {
    let last = { d: 0, t: -Infinity }, speed = 0, given, shown = 0, angle = angleOf(headingAt(route, 0)), drawn;
    return {
        /**
         * Une mesure : distance `d`, et la vitesse du tapis `v` (m/s) quand on la connaît. Avec `v`, la ville avance à cette
         * vitesse et la distance ne sert qu'à recaler quand elle change (un tapis compte souvent par paliers d'un ou dix mètres :
         * déduire la vitesse des écarts la faisait tomber à zéro entre deux paliers, d'où des saccades).
         */
        target: (d, t, v) => {
            const jump = d - shown > JUMP_M || shown - d > BACK_JUMP_M;
            if (jump) {
                shown = d;
                angle = angleOf(headingAt(route, d));
            }
            if (v !== undefined) {
                given = Math.max(0, v);
                if (d !== last.d || jump || last.t === -Infinity)
                    last = { d, t };
                return;
            }
            given = undefined;
            const dt = t - last.t;
            speed = dt > 0 && dt < STALE_S ? Math.max(0, d - last.d) / dt : 0;
            last = { d, t };
        },
        at: (t) => {
            const dt = Math.min(0.25, t - (drawn ?? t));
            drawn = t;
            const age = t - last.t;
            const moving = given ?? (age < STALE_S ? speed : 0);
            const expected = last.d + moving * Math.min(age, given === undefined ? STALE_S : PALIER_S);
            shown += moving * dt + (expected - shown - moving * dt) * ease(dt, CATCH_UP_S);
            const wanted = angleOf(headingAt(route, shown));
            const gap = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
            angle += gap * ease(dt, TURN_S);
            return { distanceM: shown, angle };
        },
    };
}
