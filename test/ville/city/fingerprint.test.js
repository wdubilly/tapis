import { describe, expect, it } from "../../helpers/vitest.js";
import { fingerprint } from "../../../ville/js/city/fingerprint.js";
const data = () => ({ features: [{ id: 1, name: "rue", coordinates: [[51.5, 25.3], [51.6, 25.4]], tall: true, roof: false, note: null }], date: "2026" });
describe("empreinte d'une ville", () => {
    it("MEM-001: la même donnée, lue deux fois, donne la même empreinte : 16 caractères hexadécimaux", () => {
        expect(fingerprint(data())).toBe(fingerprint(data()));
        expect(fingerprint(data())).toMatch(/^[0-9a-f]{16}$/);
    });
    it("MEM-001: le moindre changement de valeur change l'empreinte (un nombre, un texte, un booléen, une liste, un champ)", () => {
        const base = fingerprint(data());
        const edits = [
            (d) => { d.features[0].coordinates[1][1] += 1e-9; },
            (d) => { d.features[0].name = "ruelle"; },
            (d) => { d.features[0].tall = false; },
            (d) => { d.features[0].roof = true; },
            (d) => { d.features[0].note = 0; },
            (d) => { d.features[0].coordinates.push([0, 0]); },
            (d) => { d.features[0].extra = 1; },
            (d) => { d.date = 2026; },
        ];
        for (const edit of edits) {
            const d = data();
            edit(d);
            expect(fingerprint(d)).not.toBe(base);
        }
    });
    it("MEM-001: une valeur seule a aussi son empreinte, différente d'un type à l'autre (les données sont du JSON : pas de undefined)", () => {
        const prints = [1, "1", true, false, null, [1], { 1: 1 }].map(fingerprint);
        expect(new Set(prints).size).toBe(prints.length);
    });
});
