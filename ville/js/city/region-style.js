// Deux réglages de région de plus dans la recette (gen-09, gen-10) : la forme des repères et la teinte de l'eau.
// `reperes.eglise` : « coupole » (Italie) ou « clocher » ; `eau` : la couleur de la nappe. Sans valeur : le repli du moteur.
export const DEFAULT_REPERES = { eglise: "clocher" };
export const DEFAULT_WATER = 0x4f86a0;
const CHURCHES = new Set(["coupole", "clocher"]);
export const readReperes = (v) => (typeof v === "object" && v !== null && CHURCHES.has(v.eglise) ? { eglise: v.eglise } : undefined);
export const readWater = (v) => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : undefined);
