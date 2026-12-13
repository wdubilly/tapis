import { describe, expect, it } from "../../helpers/vitest.js";
import { CHAIN_M, JOIN_M, directedLanes, laneChains, successors } from "../../../ville/js/city/lane-chains.js";
const line = (from, to, extra = {}) => ({ lieu: "chaussee", seed: 7, bothWays: false, points: [from, to], ...extra });
const p = (x, z) => ({ x, z });
describe("figurants qui tournent aux carrefours", () => {
    it("APP-014: un tronçon à double sens se parcourt dans les deux sens", () => {
        const d = directedLanes([line(p(0, 0), p(10, 0), { bothWays: true }), line(p(0, 5), p(10, 5))]);
        expect(d.map((x) => [x.id, x.back])).toEqual([[0, false], [0, true], [1, false]]);
        expect(d[1].points[0]).toEqual(p(10, 0));
    });
    it("APP-014: la suite part de l'arrivée, dans le même lieu, sans demi-tour ; faute de mieux, le demi-tour", () => {
        const a = line(p(0, 0), p(50, 0));
        const straight = line(p(52, 0), p(100, 0));
        const turn = line(p(51, 1), p(51, 60));
        const back = line(p(50, 2), p(0, 2));
        const walk = line(p(50, 0), p(90, 0), { lieu: "trottoir" });
        const far = line(p(50 + JOIN_M + 1, 0), p(150, 0));
        const next = successors(directedLanes([a, straight, turn, back, walk, far]));
        const of = (lane) => [...next].find(([d]) => d.lane === lane)[1].map((d) => d.lane);
        expect(of(a)).toEqual([straight, turn]);
        // Au bout de l'impasse, la file d'en face (demi-tour) est la seule suite.
        const dead = successors(directedLanes([a, back]));
        expect([...dead.values()][0].map((d) => d.lane)).toEqual([back]);
    });
    it("APP-014: le trajet enchaîné est partagé, s'allonge jusqu'à CHAIN_M, ou se referme en boucle", () => {
        const square = [line(p(0, 0), p(100, 0)), line(p(100, 0), p(100, 100)), line(p(100, 100), p(0, 100)), line(p(0, 100), p(0, 0))];
        const chainOf = laneChains(square);
        const ring = chainOf(square[0], false);
        expect(ring.loop).toBe(true);
        expect(ring.lengthM).toBeCloseTo(400);
        expect(chainOf(square[0], false)).toBe(ring);
        // Une longue rue droite, tronçon après tronçon : on s'arrête à CHAIN_M ; seul, un tronçon garde son trajet.
        const street = Array.from({ length: 40 }, (_, i) => line(p(i * 100, 0), p(i * 100 + 100, 0)));
        const long = laneChains(street)(street[0], false);
        expect(long.loop).toBe(false);
        expect(long.lengthM).toBeGreaterThanOrEqual(CHAIN_M);
        expect(long.lengthM).toBeLessThan(CHAIN_M + 200);
        const alone = line(p(0, 0), p(30, 0));
        expect(laneChains([alone])(alone, false).lengthM).toBeCloseTo(30);
        const both = line(p(0, 0), p(30, 0), { bothWays: true });
        expect(laneChains([both])(both, true).loop).toBe(true);
    });
});
