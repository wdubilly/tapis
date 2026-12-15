// Mémoire des calculs d'une ville : ce qui est produit une fois (la ville convertie en mètres, les lampadaires et arbres alignés,
// les passages dans les bâtiments) est gardé sur l'appareil (IndexedDB) et relu aux ouvertures suivantes, au lieu d'être refait
// (plusieurs secondes sur un téléphone). Un calcul n'est relu que si les données de la ville ET le code du moteur sont ceux qui
// l'ont produit : une ville mise à jour, ou un moteur changé, recalcule une fois. Sans compilation (« dev »), rien n'est gardé.
import { ENGINE_V } from "./engine-version.js";
import { openStore } from "./idb-store.js";
const INERT = { use() { }, get: (_name, compute) => compute() };
/** Ouvre la mémoire de la ville `cityId` ; `engine` et `open` ne changent que dans les tests. */
export async function openMemo(cityId, engine = ENGINE_V, open = openStore) {
    const store = engine === "dev" ? null : await open();
    if (!store)
        return INERT;
    const prefix = `${cityId}:`;
    const found = await store.readAll(prefix).catch(() => []);
    const kept = new Map();
    let stamp = "";
    return {
        /** Les données de la ville sont connues : seuls les calculs faits sur ces données, par ce moteur, sont gardés. */
        use(fingerprintOf) {
            stamp = `${engine}/${fingerprintOf()}`;
            for (const record of found)
                if (record.stamp === stamp)
                    kept.set(record.name, record.value);
        },
        /** Le calcul `name` : relu s'il est gardé, sinon fait, gardé tout de suite (copie immédiate) et rendu. */
        get(name, compute) {
            if (kept.has(name))
                return kept.get(name);
            const value = compute();
            kept.set(name, value);
            store.write({ key: prefix + name, name, stamp, value }).catch(() => { });
            return value;
        },
    };
}
/** Le calcul `name` par la mémoire `memo`, ou directement s'il n'y en a pas. */
export const remember = (memo, name, compute) => (memo ? memo.get(name, compute) : compute());
