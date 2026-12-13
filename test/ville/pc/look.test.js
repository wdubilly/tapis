import { Euler, Quaternion } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { MAX_PITCH_RAD, NO_LOOK, SENSITIVITY, lookOrientation, turn } from "../../../ville/js/pc/look.js";
describe("regard à la souris", () => {
    it("APP-002: à droite on tourne à droite, vers le bas on regarde en bas", () => {
        const look = turn(NO_LOOK, 100, 50);
        expect(look.yawRad).toBeCloseTo(-100 * SENSITIVITY);
        expect(look.pitchRad).toBeCloseTo(-50 * SENSITIVITY);
    });
    it("APP-002: l'inclinaison est bornée avant la verticale, dans les deux sens", () => {
        expect(turn(NO_LOOK, 0, 10_000).pitchRad).toBe(-MAX_PITCH_RAD);
        expect(turn(NO_LOOK, 0, -10_000).pitchRad).toBe(MAX_PITCH_RAD);
    });
    it("APP-002: l'orientation rend le cap puis l'inclinaison (ordre YXZ, comme la tête)", () => {
        const { x, y, z, w } = lookOrientation({ yawRad: 1, pitchRad: -0.5 });
        const euler = new Euler().setFromQuaternion(new Quaternion(x, y, z, w), "YXZ");
        expect(euler.y).toBeCloseTo(1);
        expect(euler.x).toBeCloseTo(-0.5);
        expect(euler.z).toBeCloseTo(0);
    });
});
