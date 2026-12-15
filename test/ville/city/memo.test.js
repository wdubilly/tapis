import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { openMemo, remember } from "../../../ville/js/city/memo.js";
// rangement en faux : une table, et les écritures notées
function fakeStore({ rows = [], failRead = false, failWrite = false } = {}) {
    const written = [];
    return { written, readAll: async (prefix) => { if (failRead) throw new Error("illisible"); return rows.filter((r) => r.key.startsWith(prefix)); },
        write: async (record) => { written.push(record); if (failWrite) throw new Error("plein"); } };
}
const open = (store) => async () => store;
const row = (key, stamp, value) => ({ key, name: key.split(":")[1], stamp, value });
describe("mémoire des calculs d'une ville", () => {
    it("MEM-004: sans compilation (« dev »), rien n'est gardé : le calcul est refait à chaque fois, le rangement n'est même pas ouvert", async () => {
        const opener = vi.fn();
        const memo = await openMemo("doha", "dev", opener);
        memo.use(() => { throw new Error("l'empreinte ne se calcule pas pour rien"); });
        const compute = vi.fn(() => ({ a: 1 }));
        expect(memo.get("souq", compute)).toEqual({ a: 1 });
        memo.get("souq", compute);
        expect(compute).toHaveBeenCalledTimes(2);
        expect(opener).not.toHaveBeenCalled();
    });
    it("MEM-004: sans rangement (IndexedDB absent), c'est pareil : on recalcule", async () => {
        const memo = await openMemo("doha", "moteur1", async () => null);
        const compute = vi.fn(() => 5);
        memo.get("x", compute);
        memo.get("x", compute);
        expect(compute).toHaveBeenCalledTimes(2);
    });
    it("MEM-004: premier passage : calculé, rendu, gardé tout de suite sous « ville:nom » avec le moteur et l'empreinte ; le second passage le relit", async () => {
        const store = fakeStore();
        const memo = await openMemo("doha", "moteur1", open(store));
        memo.use(() => "f00d");
        const compute = vi.fn(() => ({ lamps: [1, 2] }));
        const first = memo.get("lamps", compute);
        expect(first).toEqual({ lamps: [1, 2] });
        expect(store.written).toEqual([{ key: "doha:lamps", name: "lamps", stamp: "moteur1/f00d", value: { lamps: [1, 2] } }]);
        expect(memo.get("lamps", compute)).toBe(first);
        expect(compute).toHaveBeenCalledTimes(1);
    });
    it("MEM-004: ouverture suivante : le calcul gardé pour ces données et ce moteur est relu, sans calcul ni écriture", async () => {
        const store = fakeStore({ rows: [row("doha:souq", "moteur1/f00d", { route: "gardée" })] });
        const memo = await openMemo("doha", "moteur1", open(store));
        memo.use(() => "f00d");
        const compute = vi.fn(() => ({ route: "recalculée" }));
        expect(memo.get("souq", compute)).toEqual({ route: "gardée" });
        expect(compute).not.toHaveBeenCalled();
        expect(store.written).toEqual([]);
    });
    it("MEM-004: ville mise à jour (empreinte des données autre) ou moteur changé : l'ancien calcul est ignoré, refait et remplacé", async () => {
        for (const [engine, print] of [["moteur1", "autre"], ["moteur2", "f00d"]]) {
            const store = fakeStore({ rows: [row("doha:souq", "moteur1/f00d", "ancien")] });
            const memo = await openMemo("doha", engine, open(store));
            memo.use(() => print);
            expect(memo.get("souq", () => "neuf")).toBe("neuf");
            expect(store.written).toEqual([{ key: "doha:souq", name: "souq", stamp: `${engine}/${print}`, value: "neuf" }]);
        }
    });
    it("MEM-004: les calculs d'une autre ville ne sont pas lus ; chaque calcul est relu ou refait à part", async () => {
        const store = fakeStore({ rows: [row("paris:souq", "m/1", "paris"), row("doha:lamps", "m/1", "lampes gardées")] });
        const memo = await openMemo("doha", "m", open(store));
        memo.use(() => "1");
        expect(memo.get("souq", () => "souq refait")).toBe("souq refait");
        expect(memo.get("lamps", () => "lampes refaites")).toBe("lampes gardées");
    });
    it("MEM-004: rangement illisible ou plein : la ville s'ouvre quand même, comme sans mémoire", async () => {
        const unreadable = await openMemo("doha", "m", open(fakeStore({ failRead: true })));
        unreadable.use(() => "1");
        expect(unreadable.get("souq", () => "calculé")).toBe("calculé");
        const full = fakeStore({ failWrite: true });
        const memo = await openMemo("doha", "m", open(full));
        memo.use(() => "1");
        expect(memo.get("souq", () => "calculé")).toBe("calculé");
        await Promise.resolve();
        expect(full.written).toHaveLength(1);
    });
    it("MEM-004: remember passe par la mémoire si elle existe, sinon calcule directement", () => {
        const memo = { get: vi.fn((_name, compute) => compute() + "!") };
        expect(remember(memo, "x", () => "a")).toBe("a!");
        expect(memo.get).toHaveBeenCalledTimes(1);
        expect(remember(undefined, "x", () => "b")).toBe("b");
    });
});
