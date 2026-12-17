import { describe, expect, it } from "../../helpers/vitest.js";
import { MOTOS } from "../../../ville/js/city/moto.js";
import { codeModels } from "../../../ville/js/city/traffic-shapes.js";
describe("les deux-roues ont leur pilote", () => {
    it("trois motos faites par code, chacune avec un pilote casqué au-dessus de la selle, légères", () => {
        const models = codeModels();
        for (const name of Object.keys(MOTOS)) {
            const model = models.get(name);
            expect(model.size.y).toBeGreaterThan(1.8);   // le casque dépasse : quelqu'un est dessus
            expect(model.size.z).toBeGreaterThan(1.9);
            expect(model.triangles).toBeLessThan(400);
        }
    });
});
