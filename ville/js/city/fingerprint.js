// Empreinte d'une donnée JSON (nombres, textes, listes, objets) : la même donnée donne la même empreinte, et le moindre changement
// de valeur en donne une autre. Sert à reconnaître une ville mise à jour (memo.js) ; pas faite pour la sécurité.
const bits = new Float64Array(1);
const words = new Uint32Array(bits.buffer);
export function fingerprint(value) {
    let a = 0x811c9dc5;
    let b = 0x9e3779b9;
    const mix = (x) => {
        a = Math.imul(a ^ x, 0x01000193);
        b = Math.imul(b + x, 0x85ebca6b) ^ (b >>> 15);
    };
    const walk = (v) => {
        if (typeof v === "number") {
            bits[0] = v;
            mix(words[0]);
            mix(words[1]);
        }
        else if (typeof v === "string") {
            mix(v.length + 0x5bd1e995);
            for (let i = 0; i < v.length; i++)
                mix(v.charCodeAt(i));
        }
        else if (Array.isArray(v)) {
            mix(0xa11a);
            mix(v.length);
            for (const item of v)
                walk(item);
        }
        else if (v !== null && typeof v === "object") {
            mix(0x0b1ec7);
            for (const key of Object.keys(v)) {
                walk(key);
                walk(v[key]);
            }
        }
        else
            mix(v === true ? 1 : v === false ? 2 : 3);
    };
    walk(value);
    return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
