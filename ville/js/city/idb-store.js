// Rangement des calculs de la ville dans IndexedDB : une base, un rayon, un enregistrement { key, name, stamp, value } par calcul.
// Sans IndexedDB (navigation privée, navigateur ancien) ou si l'ouverture échoue : `null`, et la ville est recalculée comme avant.
const DB = "treadtrek-ville";
const SHELF = "calculs";
const wait = (request) => new Promise((done, fail) => {
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
});
export async function openStore(idb = globalThis.indexedDB) {
    if (!idb)
        return null;
    try {
        const opening = idb.open(DB, 1);
        opening.onupgradeneeded = () => opening.result.createObjectStore(SHELF, { keyPath: "key" });
        const db = await wait(opening);
        const shelf = (mode) => db.transaction(SHELF, mode).objectStore(SHELF);
        return {
            /** Tous les enregistrements dont la clé commence par `prefix`. */
            readAll: async (prefix) => wait(shelf("readonly").getAll(IDBKeyRange.bound(prefix, prefix + "￿"))),
            /** Écrit (ou remplace) un enregistrement ; la copie de `record` est faite tout de suite, il peut changer après. */
            write: async (record) => wait(shelf("readwrite").put(record)),
        };
    }
    catch {
        return null;
    }
}
