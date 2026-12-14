import { describe, expect, it } from "../../helpers/vitest.js";
import { HEADWAY_M, MAX_WAIT_S, blocked, createHeadway } from "../../../ville/js/city/headway.js";
// yaw 0 : vers +Z ; π : vers -Z ; π/2 : vers +X
const car = (name, x, z, yaw = 0) => ({ agent: { name }, pose: { x, z, yaw } });
const names = (set) => [...set].map((a) => a.name).sort();
describe("distance de sécurité entre véhicules", () => {
    it("celle qui en suit une autre de trop près attend ; celle de devant roule", () => {
        expect(names(blocked([car("arriere", 0, 0), car("avant", 0, 4)]))).toEqual(["arriere"]);
    });
    it("loin devant, sur le côté, ou en face sur sa voie : personne n'attend", () => {
        expect(names(blocked([car("a", 0, 0), car("b", 0, HEADWAY_M + 1)]))).toEqual([]);
        expect(names(blocked([car("a", 0, 0), car("b", 5, 0)]))).toEqual([]);
        expect(names(blocked([car("a", 0, 0), car("b", 0, 4, Math.PI)]))).toEqual([]);
        expect(names(blocked([car("a", 0, 0), car("a2", 0, 0)]))).toEqual([]);   // même place (chargement) : pas de direction
    });
    it("au carrefour, celle qui arrive sur le flanc de l'autre attend ; l'autre passe", () => {
        expect(names(blocked([car("arrive", 0, 0), car("traverse", 0, 4, Math.PI / 2)]))).toEqual(["arrive"]);
    });
    it("l'attente retarde l'horloge de la voiture ; au-delà de MAX_WAIT_S elle repart, puis ne réattend pas tout de suite", () => {
        const h = createHeadway(), cars = [car("arriere", 0, 0), car("avant", 0, 4)];
        h.step(cars, 0.25);
        expect(h.lagOf(cars[0].agent)).toBe(0.25);
        expect(h.lagOf(cars[1].agent)).toBe(0);
        for (let i = 0; i < MAX_WAIT_S * 4 + 2; i += 1)
            h.step(cars, 0.25);
        const lagAtGo = h.lagOf(cars[0].agent);
        expect(lagAtGo).toBeLessThanOrEqual(MAX_WAIT_S + 0.25);
        h.step(cars, 0.25);
        expect(h.lagOf(cars[0].agent)).toBe(lagAtGo);
        h.step([cars[0]], 0.25);   // voie libre (la même voiture, seule) : l'attente est oubliée
        h.step(cars, 0.25);
        expect(h.lagOf(cars[0].agent)).toBe(lagAtGo + 0.25);
    });
});
