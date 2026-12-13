import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { PATH_CLEAR_M, clearOfRoute, nearestOnRoute } from "../../../ville/js/city/near-route.js";
// Un parcours vers le nord (z décroissant) le long de x = 0 : sa droite est l'est (x > 0).
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -50 }, { x: 0, z: -50 }, { x: 0, z: -100 }]);
const bin = (x, z) => ({ kind: "bin", source: "osm", at: { x, z } });
describe("chemin libre", () => {
    it("APP-009: le point le plus proche se lit sur les segments, pas seulement aux sommets", () => {
        const q = nearestOnRoute({ x: 3, z: -20 }, route);
        expect([q.x, q.z, q.d]).toEqual([0, -20, 3]);
    });
    it("APP-009: un objet sur le chemin est écarté en travers, du côté où il était ; plus loin, il ne bouge pas", () => {
        expect(clearOfRoute(bin(0.4, -30), route).at).toEqual({ x: PATH_CLEAR_M, z: -30 });
        expect(clearOfRoute(bin(-0.2, -70), route).at).toEqual({ x: -PATH_CLEAR_M, z: -70 });
        // Pile sur l'axe : à droite de la marche.
        expect(clearOfRoute(bin(0, -10), route).at.x).toBeCloseTo(PATH_CLEAR_M);
        const far = bin(3, -40);
        expect(clearOfRoute(far, route)).toBe(far);
        expect(clearOfRoute(bin(0.4, -30), route).kind).toBe("bin");
    });
});
