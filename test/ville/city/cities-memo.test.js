import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { cityFor, loadCity } from "../../../ville/js/city/cities.js";
// une mémoire en faux : elle note l'empreinte des données que la ville lui donne, et ce qu'on lui demande
const fakeMemo = (kept) => {
    const prints = [];
    return { prints, use: vi.fn((print) => { prints.push(print()); }), get: vi.fn((name, compute) => (kept && name in kept ? kept[name] : compute())) };
};
describe("la ville et la mémoire des calculs", () => {
    it("MEM-005: la ville convertie est demandée à la mémoire sous « souq », avec l'empreinte des données de l'extrait et de la boucle", async () => {
        const memo = fakeMemo();
        const souq = await loadCity("doha-corniche", memo);
        expect(souq.route.lengthM).toBeGreaterThan(1000);
        expect(memo.get).toHaveBeenCalledWith("souq", expect.any(Function));
        expect(memo.prints[0]).toMatch(/^[0-9a-f]{16}$/);
    });
    it("MEM-005: l'empreinte est calculée une seule fois par ville chargée, même si on la redemande", async () => {
        const memo = fakeMemo();
        await loadCity("doha-corniche", memo);
        cityFor("doha-corniche", memo);
        expect(memo.prints).toHaveLength(2);
        expect(memo.prints[1]).toBe(memo.prints[0]);
    });
    it("MEM-005: si la mémoire a déjà la ville pour ces données, c'est elle qui est rendue, sans rien recalculer", async () => {
        const kept = { route: { lengthM: 42 } };
        expect(await loadCity("doha-corniche", fakeMemo({ souq: kept }))).toBe(kept);
    });
    it("MEM-005: sans mémoire, la ville est calculée comme avant, à chaque demande", async () => {
        await loadCity("doha-corniche");
        expect(cityFor("doha-corniche")).not.toBe(cityFor("doha-corniche"));
    });
});
