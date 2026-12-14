import { describe, expect, it } from "../../helpers/vitest.js";
import { TILT_GAIN, gradeAt, tiltFor } from "../../../ville/js/route/profile.js";
describe("pente du parcours de ville à une distance marchée", () => {
    it("lue à la même proportion du tour, la boucle recommence ; sans profil ni longueur, plat", () => {
        const profile = { stepM: 10, grades: [0, 2, 4, 6] };
        expect([gradeAt(profile, 80, 0), gradeAt(profile, 80, 25), gradeAt(profile, 80, 79), gradeAt(profile, 80, 80 + 45), gradeAt(profile, 80, -5)]).toEqual([0, 2, 6, 4, 6]);
        expect([gradeAt(undefined, 80, 10), gradeAt({ grades: [] }, 80, 10), gradeAt(profile, 0, 10)]).toEqual([0, 0, 0]);
    });
    it("le regard se lève en montée, s'abaisse en descente", () => {
        expect(tiltFor(0)).toBe(0);
        expect(tiltFor(10)).toBeCloseTo(Math.atan(0.1) * TILT_GAIN);
        expect(tiltFor(-4)).toBeLessThan(0);
    });
});
