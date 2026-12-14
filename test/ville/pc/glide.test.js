import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { BACK_JUMP_M, JUMP_M, createGlide } from "../../../ville/js/pc/glide.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }, { x: 100, z: -100 }], false);
/** Dessine de `from` à `to` (s), soixante fois par seconde, avec une mesure par seconde à `speed` m/s. */
function run(glide, from, to, speed, start = 0) {
    const out = [];
    for (let i = Math.round(from * 60); i <= to * 60; i++) {
        if (i % 60 === 0 && speed !== null)
            glide.target(start + speed * (i / 60 - from), i / 60);
        out.push(glide.at(i / 60));
    }
    return out;
}
describe("marche continue dans la ville", () => {
    it("avance sans à-coup entre deux mesures, à la vitesse du tapis", () => {
        const steps = run(createGlide(route), 0, 12, 1.25).map((s) => s.distanceM);
        const moves = steps.slice(1).map((d, i) => d - steps[i]).slice(5 * 60);
        expect(Math.min(...moves)).toBeGreaterThan(0.015);
        expect(Math.max(...moves)).toBeLessThan(0.027);
        expect(Math.abs(steps.at(-1) - 15)).toBeLessThan(0.5);
    });
    it("s'arrête quand les mesures cessent, et ne recule pas", () => {
        const glide = createGlide(route);
        run(glide, 0, 5, 1.25);
        const after = run(glide, 5, 12, null).map((s) => s.distanceM);
        expect(after.at(-1) - after.at(-60)).toBeLessThan(0.02);
        expect(after.at(-1)).toBeLessThan(10);
    });
    it("une reprise de séance place la ville d'un coup ; un angle de rue se prend en douceur", () => {
        const glide = createGlide(route);
        glide.at(0);
        glide.target(85, 1);
        expect(85).toBeGreaterThan(JUMP_M);
        expect(glide.at(1).distanceM).toBeCloseTo(85);
        expect(glide.at(1).angle).toBeCloseTo(0);
        const turn = run(glide, 2, 26, 1.25, 85).map((s) => s.angle);
        const moves = turn.slice(1).map((a, i) => Math.abs(a - turn[i]));
        expect(Math.max(...moves)).toBeLessThan(0.06);
        expect(turn.at(-1)).toBeCloseTo(Math.PI / 2, 1);
    });
    it("vitesse du tapis connue : fluide même si sa distance avance par paliers de 10 m, mesurée quatre fois par seconde", () => {
        const glide = createGlide(route), steps = [], v = 1.25;
        for (let i = 0; i <= 30 * 60; i++) {
            const t = i / 60;
            if (i % 15 === 0)
                glide.target(Math.floor((v * t) / 10) * 10, t, v);   // compteur du tapis : paliers de 10 m
            steps.push(glide.at(t).distanceM);
        }
        const moves = steps.slice(1).map((d, i) => d - steps[i]).slice(12 * 60);
        expect(Math.min(...moves)).toBeGreaterThan(0.01);   // jamais d'arrêt entre deux paliers
        expect(Math.max(...moves)).toBeLessThan(0.05);   // ni de bond au palier suivant
        expect(Math.abs(steps.at(-1) - v * 30)).toBeLessThan(10);
    });
    it("vitesse nulle (pause, arrêt) : la ville s'arrête ; une vitesse négative compte pour zéro", () => {
        const glide = createGlide(route);
        glide.target(20, 0, 1);
        glide.target(20, 0.25, -3);
        const a = glide.at(10).distanceM, b = glide.at(12).distanceM;
        expect(Math.abs(b - a)).toBeLessThan(0.01);
    });
    it("compteur du tapis bloqué ou en retard : la ville ne recule jamais (elle bouclait sur quinze mètres)", () => {
        const glide = createGlide(route), seen = [];
        for (let i = 0; i <= 60 * 60; i++) { const t = i / 60; if (i % 60 === 0) glide.target(0, t, 1.25); seen.push(glide.at(t).distanceM); }
        expect(Math.min(...seen.slice(1).map((d, i) => d - seen[i]))).toBeGreaterThanOrEqual(0);
        expect(seen.at(-1)).toBeGreaterThan(JUMP_M);
        glide.target(seen.at(-1) - BACK_JUMP_M - 1, 61, 0);   // un vrai retour en arrière place la ville d'un coup
        expect(glide.at(61).distanceM).toBeCloseTo(seen.at(-1) - BACK_JUMP_M - 1);
    });
});
