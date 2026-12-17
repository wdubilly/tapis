import { describe, expect, it } from "../../helpers/vitest.js";
import { GLANCE_EVERY_S, GLANCE_HOLD_S, GLANCE_RAD, GLANCE_TURN_S, LANDMARK_HOLD_S, MAX_LANDMARK_RAD, besideYaw, createGlance, GLANCE_CLEAR_M, wallInView } from "../../../ville/js/pc/glance.js";

const run = (g, seconds, speed = 1.2, dt = 0.1) => { const out = []; for (let t = 0; t < seconds; t += dt) out.push(g.at(dt, speed)); return out; };
describe("coup d'œil sur le côté (gen-15)", () => {
    it("rien à l'arrêt ; en marchant, un coup d'œil dans l'intervalle prévu, qui tourne, reste puis revient", () => {
        const g = createGlance(7);
        expect(run(g, 120, 0).every((a) => a === 0)).toBe(true);
        const angles = run(g, GLANCE_EVERY_S[1] + 10);
        const first = angles.findIndex((a) => a !== 0) * 0.1;
        expect(first).toBeGreaterThan(GLANCE_EVERY_S[0] - 0.2);
        expect(first).toBeLessThan(GLANCE_EVERY_S[1]);
        expect(Math.max(...angles.map(Math.abs))).toBeCloseTo(GLANCE_RAD);
        const busy = angles.filter((a) => a !== 0).length * 0.1;
        expect(busy).toBeCloseTo(2 * GLANCE_TURN_S + GLANCE_HOLD_S, 0);
        expect(angles.at(-1)).toBe(0);
    });
    it("un côté puis l'autre ; une fois commencé, il se finit même si l'on s'arrête", () => {
        const g = createGlance(3), first = run(g, 70).find((a) => a !== 0);
        const second = run(g, 70).find((a) => a !== 0);
        expect(Math.sign(first)).toBe(-Math.sign(second));
        const h = createGlance(3); run(h, GLANCE_EVERY_S[0]);
        while (h.at(0.1, 1.2) === 0);
        expect(h.at(0.1, 0)).not.toBe(0);
    });
});
describe("coup d'œil vers un repère qu'on longe (gen-15)", () => {
    it("le repère proche et de côté : à droite le regard tourne à droite (négatif) ; ni devant, ni loin, ni derrière", () => {
        const at = { x: 0, z: 0 };
        expect(besideYaw([{ x: 20, z: -5 }], at, 0).yaw).toBeLessThan(-0.45);
        expect(besideYaw([{ x: -20, z: 0 }], at, 0)).toEqual({ key: 0, yaw: Math.PI / 2 });
        expect(besideYaw([{ x: 0, z: -30 }, { x: 80, z: 0 }, { x: 5, z: 30 }], at, 0)).toBeNull();
        expect(besideYaw([{ x: 30, z: 0 }, { x: 10, z: 0 }], at, 0).key).toBe(1);
        // en marchant vers l'est (ville tournée d'un quart de tour, souq.js), le nord est à gauche
        expect(besideYaw([{ x: 0, z: -20 }], at, Math.PI / 2).yaw).toBeCloseTo(Math.PI / 2);
    });
    it("en passant : le regard va vers le repère, une seule fois, au plus 70°, et reste plus longtemps ; puis les coups d'œil au hasard", () => {
        const g = createGlance(5), beside = { key: 2, yaw: -1.5 }, angles = [];
        for (let t = 0; t < 12; t += 0.1) angles.push(g.at(0.1, 1.2, beside));
        expect(Math.min(...angles)).toBeCloseTo(-MAX_LANDMARK_RAD);
        expect(angles.filter((a) => a !== 0).length * 0.1).toBeCloseTo(2 * GLANCE_TURN_S + LANDMARK_HOLD_S, 0);
        expect(angles.slice(-10).every((a) => a === 0)).toBe(true);
        expect(g.at(0.1, 1.2, beside)).toBe(0);
    });
    it("APP-006: un mur tout près dans la direction du regard se voit, dans la ville tournée comme besideYaw ; au-delà, non", () => {
        const at = { x: 10, z: 5 };
        let checked = 0;
        for (const angle of [0, 0.7, -2]) {
            for (let k = 0; k < 16; k++) {
                const spot = { x: at.x + 3 * Math.cos(k / 2.5), z: at.z + 3 * Math.sin(k / 2.5) };
                const beside = besideYaw([spot], at, angle);
                if (beside === null)
                    continue;
                const wall = (p) => Math.hypot(p.x - spot.x, p.z - spot.z) < 0.5;
                expect(wallInView(wall, at, angle, beside.yaw)).toBe(true);
                expect(wallInView(wall, at, angle, beside.yaw + Math.PI)).toBe(false);
                checked++;
            }
        }
        expect(checked).toBeGreaterThan(6);
        const far = (p) => Math.hypot(p.x, p.z) > GLANCE_CLEAR_M + 1;
        expect(wallInView(far, { x: 0, z: 0 }, 0, 0.5)).toBe(false);
    });
    it("APP-006: le coup d'œil vers un mur est abandonné : vers un repère caché, ou au hasard vers une ruelle étroite", () => {
        const g = createGlance();
        expect(g.at(0.1, 1.2, { key: 7, yaw: 0.9 }, () => true)).toBe(0);
        // Le repère compte comme vu : pas de coup d'œil vers lui ensuite.
        expect(g.at(0.1, 1.2, { key: 7, yaw: 0.9 }, () => false)).toBe(0);
        const lane = createGlance(), open = createGlance();
        let [walled, free] = [0, 0];
        for (let t = 0; t < 2 * GLANCE_EVERY_S[1]; t += 0.1) {
            walled = Math.max(walled, Math.abs(lane.at(0.1, 1.2, null, () => true)));
            free = Math.max(free, Math.abs(open.at(0.1, 1.2, null, () => false)));
        }
        expect([walled, free > 0.5]).toEqual([0, true]);
    });
});
