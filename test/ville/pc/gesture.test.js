import { describe, expect, it } from "../../helpers/vitest.js";
import { CYCLE, DURATION, EVERY_S, FIRST_S, HEAD_BACK, MIN_GAP_S, STOP_S, armGesture, createGestures, headYaw, stepGestures } from "../../../ville/js/pc/gesture.js";
const WALK = 1.4;
// avance `seconds` secondes par pas de 0,1 s, rend les gestes vus (non nuls) dans l'ordre
function run(g, from, seconds, speed = WALK) {
    const seen = [];
    for (let t = from; t < from + seconds; t += 0.1) { const s = stepGestures(g, t, 0.1, speed); if (s.kind && seen.at(-1) !== s.kind) seen.push(s.kind); }
    return seen;
}
describe("gestes du personnage", () => {
    it("rien avant le premier geste, puis un geste toutes les EVERY_S secondes, dans l'ordre du cycle", () => {
        const g = createGestures();
        expect(run(g, 0, FIRST_S - 0.5)).toEqual([]);
        expect(run(g, FIRST_S - 0.5, 60)).toEqual(["regard", "invite", "salut"]);
        const more = createGestures();
        expect(run(more, 0, 5 * EVERY_S + 40)).toEqual([...CYCLE, "regard"]);
    });
    it("un geste monte, culmine puis redescend, et se termine à sa durée", () => {
        const g = createGestures();
        const e = (t) => stepGestures(g, t, 0.1, WALK).e;
        expect(e(FIRST_S)).toBeCloseTo(0, 1); expect(e(FIRST_S + DURATION.regard / 2)).toBe(1); expect(e(FIRST_S + DURATION.regard - 0.05)).toBeLessThan(0.3);
        expect(stepGestures(g, FIRST_S + DURATION.regard + 0.01, 0.1, WALK)).toEqual({ kind: null, e: 0 });
    });
    it("arrêté assez longtemps, il t'invite à repartir, sans attendre le geste suivant ; jamais deux gestes trop rapprochés", () => {
        const g = createGestures();
        const seen = run(g, 0, STOP_S + 1, 0);
        expect(seen).toEqual(["invite"]);
        expect(stepGestures(g, 20, 0.1, 0).kind).toBe(null);   // fin du geste : le compteur d'arrêt repart de zéro
        const after = createGestures(); run(after, 0, STOP_S + DURATION.invite + 0.5, 0);
        expect(after.last).toBeGreaterThan(0);
        expect(stepGestures(after, after.last + MIN_GAP_S - 1, 0.1, 0).kind).toBe(null);
    });
    it("marcher remet le compteur d'arrêt à zéro", () => {
        const g = createGestures(); run(g, 0, STOP_S - 1, 0); expect(g.still).toBeGreaterThan(1); stepGestures(g, 3, 0.1, WALK); expect(g.still).toBe(0);
    });
    it("la tête te regarde par-dessus l'épaule pendant un geste, et balaie un peu au repos", () => {
        expect(headYaw({ kind: "regard", e: 1 }, 0)).toBeCloseTo(-HEAD_BACK);
        expect(Math.abs(headYaw({ kind: null, e: 0 }, Math.PI / 1.2))).toBeCloseTo(0.12, 1);
        expect(headYaw({ kind: null, e: 0 }, 0)).toBe(0);
    });
    it("le bras droit : levé devant qui fait signe (invite), levé sur le côté qui salue (salut), sinon au repos", () => {
        const inv = armGesture({ kind: "invite", e: 1 }, 0); expect(inv.x).toBeCloseTo(1.9); expect(inv.z).toBe(0); expect(inv.elbow).toBeCloseTo(0.9);
        expect(armGesture({ kind: "invite", e: 1 }, Math.PI / 18).elbow).toBeGreaterThan(1.3);
        const sal = armGesture({ kind: "salut", e: 1 }, 0); expect(sal.z).toBeCloseTo(2.6); expect(sal.x).toBe(0); expect(sal.elbow).toBeCloseTo(0);
        expect(armGesture({ kind: "salut", e: 0.5 }, Math.PI / 20).elbow).toBeCloseTo(0.5 * 0.4);
        expect(armGesture({ kind: "regard", e: 1 }, 1)).toEqual({ x: 0, z: 0, elbow: 0 }); expect(armGesture({ kind: null, e: 0 }, 1)).toEqual({ x: 0, z: 0, elbow: 0 });
    });
});
