import { afterEach, describe, expect, it } from "../../helpers/vitest.js";
import { openStore } from "../../../ville/js/city/idb-store.js";
globalThis.IDBKeyRange = { bound: (low, high) => ({ low, high }) };
afterEach(() => { delete globalThis.indexedDB; });
// IndexedDB en faux : chaque requête répond (ou échoue) au tour suivant, comme le vrai
const reply = (request, fail) => { queueMicrotask(() => { if (fail) { request.error = new Error("échec"); request.onerror?.(); } else request.onsuccess?.(); }); return request; };
function fakeDb({ rows = [], failRead = false, failOpen = false, throwOpen = false } = {}) {
    const log = { created: [], put: [], ranges: [], modes: [] };
    const db = {
        createObjectStore: (name, options) => log.created.push([name, options]),
        transaction: (shelf, mode) => { log.modes.push([shelf, mode]); return { objectStore: () => ({
            getAll: (range) => { log.ranges.push(range); return reply({ result: rows.filter((r) => r.key >= range.low && r.key <= range.high) }, failRead); },
            put: (record) => { log.put.push(record); return reply({ result: record.key }); },
        }) }; },
    };
    const idb = { open: (name, version) => {
        if (throwOpen) throw new Error("refusé");
        log.opened = [name, version];
        const request = { result: db };
        queueMicrotask(() => { request.onupgradeneeded?.(); if (failOpen) { request.error = new Error("bloqué"); request.onerror?.(); } else request.onsuccess?.(); });
        return request;
    } };
    return { idb, log };
}
describe("rangement IndexedDB des calculs", () => {
    it("MEM-003: sans IndexedDB (navigation privée, vieux navigateur), le rangement est null : on recalcule", async () => {
        expect(await openStore()).toBeNull();
        expect(await openStore(undefined)).toBeNull();
    });
    it("MEM-003: une ouverture qui échoue (refusée ou bloquée) donne aussi null, sans erreur", async () => {
        expect(await openStore(fakeDb({ failOpen: true }).idb)).toBeNull();
        expect(await openStore(fakeDb({ throwOpen: true }).idb)).toBeNull();
    });
    it("MEM-003: la base « treadtrek-ville » crée son rayon « calculs » (clé : key) à la première ouverture, par défaut dans indexedDB", async () => {
        const { idb, log } = fakeDb();
        globalThis.indexedDB = idb;
        expect(await openStore()).not.toBeNull();
        expect(log.opened).toEqual(["treadtrek-ville", 1]);
        expect(log.created).toEqual([["calculs", { keyPath: "key" }]]);
    });
    it("MEM-003: lit tous les enregistrements d'une ville (clés qui commencent par son nom) et écrit un enregistrement", async () => {
        const rows = [{ key: "doha:souq", v: 1 }, { key: "doha:lamps", v: 2 }, { key: "paris:souq", v: 3 }];
        const { idb, log } = fakeDb({ rows });
        const store = await openStore(idb);
        expect((await store.readAll("doha:")).map((r) => r.v)).toEqual([1, 2]);
        expect(log.ranges).toEqual([{ low: "doha:", high: "doha:￿" }]);
        await store.write({ key: "doha:trees", value: [] });
        expect(log.put).toEqual([{ key: "doha:trees", value: [] }]);
        expect(log.modes).toEqual([["calculs", "readonly"], ["calculs", "readwrite"]]);
    });
    it("MEM-003: une lecture qui échoue est une promesse refusée (memo.js la traite comme « rien de gardé »)", async () => {
        const store = await openStore(fakeDb({ failRead: true }).idb);
        await expect(store.readAll("doha:")).rejects.toThrow("échec");
    });
});
