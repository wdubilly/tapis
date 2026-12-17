// L'ambiance de plein jour d'une région (champ `ambiance` de la recette) : le bleu du zénith et celui de l'horizon, la teinte de
// la lumière du ciel (celle des ombres : un mauve doux plutôt qu'un gris) et la part de nuages. Tout lieu sorti du générateur la
// reçoit de sa région, sans réglage propre. Sans valeur, le repli garde le ciel d'avant les ambiances.
export const DEFAULT_AMBIANCE = { zenith: 0x5f9fd8, horizon: 0xe4edf2, ombre: 0xbfd9ef, nuages: 0 };
const isColour = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
/** Lit une ambiance : trois couleurs et une part de nuages de 0 à 1 ; une valeur mal formée est refusée. */
export function readAmbiance(v) {
    if (typeof v !== "object" || v === null)
        return undefined;
    const { zenith, horizon, ombre, nuages } = v;
    const valid = [zenith, horizon, ombre].every(isColour) && typeof nuages === "number" && nuages >= 0 && nuages <= 1;
    return valid ? { zenith, horizon, ombre, nuages } : undefined;
}
