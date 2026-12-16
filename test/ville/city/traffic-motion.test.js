import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { FADE_M, KEEP_OUT_M, NEAR_FADE_M, SIDESTEP_M, SIDE_DEAD_M, STEP_FROM_M, STEP_FULL_M, poseAt } from "../../../ville/js/city/traffic-motion.js";
const agent = (extra = {}) => ({
    type: "berline",
    model: "sedan",
    lieu: "chaussee",
    path: createPath([{ x: 0, z: 0 }, { x: 100, z: 0 }], false),
    startM: 50,
    speedMs: 5,
    reverse: false,
    gabarit: { longueurM: 4.6, largeurM: 1.8, hauteurM: 1.45 },
    ...extra,
});
const far = { x: 50, z: 500 };
describe("mouvement des figurants", () => {
    it("APP-014: le figurant avance le long de son trajet, le nez dans son sens, et reboucle", () => {
        expect(poseAt(agent(), 2, far)).toMatchObject({ x: 60, z: 0, grow: 1 });
        expect(poseAt(agent(), 0, far).yaw).toBeCloseTo(Math.PI / 2);
        expect(poseAt(agent(), 12, far).x).toBeCloseTo(10);
        const back = poseAt(agent({ reverse: true }), 2, far);
        expect(back.x).toBeCloseTo(40);
        expect(back.yaw).toBeCloseTo(-Math.PI / 2);
    });
    it("APP-014: aucun ne surgit : il grandit et rapetisse sur FADE_M au bout de son trajet", () => {
        expect(poseAt(agent({ startM: 0 }), 0, far).grow).toBe(0);
        expect(poseAt(agent({ startM: 0 }), FADE_M / 2 / 5, far).grow).toBeCloseTo(0.5);
        expect(poseAt(agent({ startM: 100 - FADE_M / 4 }), 0, far).grow).toBeCloseTo(0.25);
        expect(poseAt(agent({ startM: FADE_M / 4, reverse: true }), 0, far).grow).toBeCloseTo(0.25);
    });
    it("APP-014: retiré de l'image à moins de KEEP_OUT_M de l'utilisateur, il rapetisse de KEEP_OUT_M + NEAR_FADE_M à KEEP_OUT_M", () => {
        const user = (d) => ({ x: 50, z: d });
        expect(poseAt(agent(), 0, user(KEEP_OUT_M - 0.5)).grow).toBe(0);
        expect(KEEP_OUT_M).toBeLessThan(2);
        expect(poseAt(agent(), 0, user(0)).grow).toBe(0);
        expect(poseAt(agent(), 0, user(KEEP_OUT_M + NEAR_FADE_M / 2)).grow).toBeCloseTo(0.5);
        expect(poseAt(agent(), 0, user(KEEP_OUT_M + NEAR_FADE_M)).grow).toBe(1);
    });
    it("APP-014: sur un trajet en boucle, il ne rapetisse jamais à la jonction", () => {
        const ring = createPath([{ x: 0, z: 0 }, { x: 100, z: 0 }, { x: 100, z: 100 }, { x: 0, z: 0 }], true);
        expect(poseAt(agent({ path: ring, startM: 0 }), 0, far).grow).toBe(1);
    });
    it("APP-014: un piéton qui approche s'écarte sur le côté où il est déjà ; une voiture garde sa voie", () => {
        const walker = agent({ lieu: "trottoir" });   // à x = 50, z = 0 au départ, trajet le long de x (normale : -z)
        expect(poseAt(walker, 0, { x: 50 - STEP_FROM_M - 1, z: 0.6 }).z).toBe(0);                       // encore loin : rien
        const mid = poseAt(walker, 0, { x: 44, z: 0.6 });                                               // à 6 m : à mi-chemin
        expect(mid.z).toBeCloseTo(-SIDESTEP_M * (STEP_FROM_M - 6) / (STEP_FROM_M - STEP_FULL_M), 1);  // loin du marcheur (z > 0)
        expect(poseAt(walker, 0, { x: 47, z: -0.6 }).z).toBeCloseTo(SIDESTEP_M);                       // marcheur de l'autre côté
        expect(poseAt(walker, 0, { x: 47, z: 0 }).z).toBeCloseTo(-SIDESTEP_M);                          // pile dans l'axe : un côté fixe
        expect(poseAt(agent(), 0, { x: 47, z: 0.2 }).z).toBe(0);                                        // voiture : jamais
    });
    it("APP-014: dans l'axe du piéton, le côté reste le sien et change en continu : plus de passage brusque de droite à gauche", () => {
        const walker = (startM) => agent({ lieu: "trottoir", startM });
        const zAt = (w, uz) => poseAt(w, 0, { x: 47, z: uz }).z;
        expect(zAt(walker(50), 0.01)).toBeCloseTo(zAt(walker(50), -0.01), 1);            // même côté, de part et d'autre de l'axe
        expect(zAt(walker(51), 0.01)).toBeCloseTo(zAt(walker(51), -0.01), 1);
        expect(zAt(walker(50), 0)).toBeCloseTo(-zAt(walker(51), 0), 5);                  // deux piétons, deux côtés propres
        const steps = Array.from({ length: 41 }, (_, k) => zAt(walker(50), (k - 20) * SIDE_DEAD_M / 10));
        for (let k = 1; k < steps.length; k++) expect(Math.abs(steps[k] - steps[k - 1])).toBeLessThan(0.5 * SIDESTEP_M);   // jamais de saut
    });
    it("un piéton dont le trajet longe un mur s'écarte moins (agent.room), et pas du tout sans place ; sans `room`, comme avant", () => {
        const user = (d) => ({ x: 50, z: d });
        const lateral = (extra) => Math.abs(poseAt(agent({ lieu: "trottoir", startM: 50, speedMs: 0, ...extra }), 0, user(STEP_FULL_M)).z);
        expect(lateral({})).toBeCloseTo(SIDESTEP_M); expect(lateral({ room: 5 })).toBeCloseTo(SIDESTEP_M);
        expect(lateral({ room: 0.4 })).toBeCloseTo(0.4); expect(lateral({ room: 0 })).toBe(0);
    });
});
