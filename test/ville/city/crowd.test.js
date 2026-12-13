import { describe, expect, it } from "../../helpers/vitest.js";
import { CROWD_RADIUS_M, RANK_FADE_M, capped, createCrowd, poolCaps } from "../../../ville/js/city/crowd.js";
import { createPath } from "../../../ville/js/route/path.js";
const lane = createPath([{ x: 20, z: 0 }, { x: 20, z: -1000 }], false);
const agent = (startM, lieu = "trottoir", model = "a") => ({ path: lane, startM, speedMs: 1, reverse: false, lieu, model });
const all = (byModel) => [...byModel.values()].flat();
describe("foule autour du marcheur (gen-11)", () => {
    it("APP-014: la réserve grandit avec la boucle, jamais moins que le plafond du profil", () => {
        expect(poolCaps({ vehicles: 2, pedestrians: 3 }, 100)).toEqual({ vehicles: 2, pedestrians: 3 });
        expect(poolCaps({ vehicles: 2, pedestrians: 3 }, 4 * 2 * CROWD_RADIUS_M)).toEqual({ vehicles: 8, pedestrians: 12 });
    });
    it("APP-014: seuls les plus proches sont dessinés, dans le plafond de chaque sorte, en fondu au bord", () => {
        const crowd = createCrowd([...Array.from({ length: 40 }, (_, i) => agent(10 + i * 24)), agent(500, "chaussee", "b"), agent(520, "chaussee", "b")], { vehicles: 1, pedestrians: 4 });
        const shown = crowd.at(0, { x: 0, z: -500 });
        expect(shown.get("a")).toHaveLength(4);
        expect(shown.get("b")).toHaveLength(1);
        expect(shown.get("a").every((o) => o.d < 60)).toBe(true);
        expect(all(createCrowd([agent(500)], { vehicles: 1, pedestrians: 1 }).at(0, { x: 0, z: -500 + CROWD_RADIUS_M - 4 }))[0].grow).toBeLessThan(1);
        expect(all(crowd.at(0, { x: 5000, z: 0 }))).toEqual([]);
    });
    it("la foule d'une image n'est calculée qu'une fois", () => {
        const crowd = createCrowd([agent(500)], { vehicles: 1, pedestrians: 1 });
        const user = { x: 0, z: -500 };
        const first = crowd.at(1, user);
        expect(crowd.at(1.001, user)).toBe(first);
        expect(crowd.at(1.1, user)).not.toBe(first);
        expect(crowd.at(1.1, { x: 1, z: -500 })).not.toBe(first);
        expect(crowd.at(1.1, { x: 1, z: -499 }).get("a")).toHaveLength(1);
    });
    it("APP-014: au plafond, le dernier admis s'efface en douceur avant d'être remplacé, jamais d'un coup", () => {
        const near = [0, 10, 40, 50].map((d) => ({ d }));
        const kept = capped(near, 3);
        expect(kept.map((k) => k.d)).toEqual([0, 10, 40]);
        expect(kept[0].rank).toBe(1);
        expect(kept[2].rank).toBeCloseTo(10 / RANK_FADE_M);
        expect(capped(near, 10).every((k) => k.rank === 1)).toBe(true);
    });
});

