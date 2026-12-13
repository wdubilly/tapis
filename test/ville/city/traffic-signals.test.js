import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { CYCLE_S, GREEN_S, MERGE_M, STOP_BACK_M, axisOf, greenFrom, isGreen, stopsOn, travelledAt } from "../../../ville/js/city/traffic-signals.js";
import { poseAt } from "../../../ville/js/city/traffic-motion.js";
// Une rue vers l'est (axe 0), 400 m, avec un feu à 200 m.
const east = createPath([{ x: 0, z: 0 }, { x: 400, z: 0 }], false);
const car = (extra = {}) => ({ lieu: "chaussee", path: east, startM: 0, speedMs: 10, stops: stopsOn(east, [{ x: 200, z: 3 }]), queueM: 0, gabarit: { longueurM: 4, largeurM: 2, hauteurM: 1.5 }, ...extra });
describe("voitures aux feux", () => {
    it("APP-014: un cycle commun : vert est-ouest, tout rouge, vert nord-sud, tout rouge ; jamais deux axes au vert", () => {
        expect(axisOf({ x: 1, z: 0.2 })).toBe(0);
        expect(axisOf({ x: 0.1, z: -1 })).toBe(1);
        for (let t = 0; t < CYCLE_S; t += 0.5)
            expect(isGreen(0, t) && isGreen(1, t)).toBe(false);
        expect(isGreen(0, 1)).toBe(true);
        expect(isGreen(0, GREEN_S + 1)).toBe(false);
        expect(isGreen(1, CYCLE_S / 2 + 1)).toBe(true);
        expect(greenFrom(0, 1)).toBe(1);
        expect(greenFrom(0, GREEN_S + 1)).toBe(CYCLE_S);
        expect(greenFrom(1, -25)).toBe(-20);
    });
    it("APP-014: les arrêts d'un trajet : un peu avant chaque feu proche, deux feux d'un même carrefour fusionnés, les feux lointains ignorés", () => {
        expect(stopsOn(east, [{ x: 200, z: 3 }])).toEqual([{ at: 200 - STOP_BACK_M, axis: 0 }]);
        expect(stopsOn(east, [{ x: 200, z: 3 }, { x: 200 + MERGE_M / 2, z: -3 }])).toHaveLength(1);
        expect(stopsOn(east, [{ x: 200, z: 30 }, { x: 900, z: 0 }, { x: 1, z: 0 }])).toEqual([]);
        const dot = createPath([{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: -50 }], false);
        expect(stopsOn(dot, [{ x: 0, z: -30 }])[0].axis).toBe(1);
    });
    it("APP-014: au rouge, la voiture attend au feu (à sa place de file), puis repart au vert", () => {
        // Arrivée au feu (196 m) à 19,6 s : rouge pour l'est-ouest jusqu'à 40 s.
        const a = car();
        expect(travelledAt(a, 10)).toBeCloseTo(100);
        expect(travelledAt(a, 25)).toBeCloseTo(196);
        expect(travelledAt(a, 39)).toBeCloseTo(196);
        expect(travelledAt(a, 45)).toBeCloseTo(246);
        const queued = car({ queueM: 13 });
        expect(travelledAt(queued, 30)).toBeCloseTo(183);
        // Au vert, on passe sans s'arrêter ; revenir en arrière dans le temps recalcule depuis le départ.
        const early = car({ startM: 100 });
        expect(travelledAt(early, 12)).toBeCloseTo(220);
        expect(travelledAt(early, 5)).toBeCloseTo(150);
        // Deuxième tour : l'arrêt revient.
        const lap = car({ startM: 300 });
        expect(travelledAt(lap, 30)).toBeCloseTo(596);
    });
    it("APP-014: la pose suit les feux ; une voiture sans feux roule sans s'arrêter", () => {
        const far = { x: 1e6, z: 1e6 };
        expect(poseAt(car(), 30, far).x).toBeCloseTo(196);
        expect(poseAt(car({ stops: [] }), 30, far).x).toBeCloseTo(300);
    });
});
