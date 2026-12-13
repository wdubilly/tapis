import { describe, expect, it } from "../../helpers/vitest.js";
import { propKind, signType } from "../../../tools/ville/osm-tags.ts";
import { feature } from "../../../tools/ville/osm-feature.ts";
describe("feux et panneaux relevés", () => {
    it("APP-009: un feu tricolore est relevé comme tel, un panneau garde son genre", () => {
        expect(propKind({ highway: "traffic_signals" })).toBe("signal");
        expect(signType({ highway: "stop" })).toBe("stop");
        expect(signType({ traffic_sign: "FR:AB4" })).toBe("stop");
        expect(signType({ traffic_sign: "DE:206" })).toBe("stop");
        expect(signType({ traffic_sign: "stop" })).toBe("stop");
        expect(signType({ highway: "give_way" })).toBe("danger");
        expect(signType({ traffic_sign: "FR:A13a" })).toBe("danger");
        expect(signType({ traffic_sign: "DE:101" })).toBe("danger");
        expect(signType({ traffic_sign: "hazard" })).toBe("danger");
        expect(signType({ traffic_sign: "FR:B1" })).toBe("autre");
        expect(signType({ traffic_sign: "DE:274" })).toBe("autre");
    });
    it("APP-009: l'entité d'un panneau porte son genre ; celle d'un feu, son seul type", () => {
        const node = (tags) => feature({ type: "node", id: 1, lat: 48.85, lon: 2.35, tags });
        expect(node({ highway: "stop" })?.properties).toEqual({ kind: "sign", sign: "stop" });
        expect(node({ highway: "traffic_signals" })?.properties).toEqual({ kind: "signal" });
    });
});
