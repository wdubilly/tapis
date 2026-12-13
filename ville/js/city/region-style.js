// Réglages de région de plus dans la recette (gen-09 à gen-12) : la forme des repères, la teinte de l'eau, la hauteur des maisons.
// `reperes.eglise` : « coupole » (Italie) ou « clocher » ; `eau` : la couleur de la nappe. Sans valeur : le repli du moteur.
export const DEFAULT_REPERES = { eglise: "clocher" };
export const DEFAULT_WATER = 0x4f86a0;
const CHURCHES = new Set(["coupole", "clocher"]);
export const readReperes = (v) => (typeof v === "object" && v !== null && CHURCHES.has(v.eglise) ? { eglise: v.eglise } : undefined);
/** Hauteur (m) d'un bâtiment dont OpenStreetMap ne dit rien : deux niveaux ; la région en dit mieux (Paris : six étages). */
export const DEFAULT_HEIGHT = 7;
export const readHeight = (v) => (typeof v === "number" && v >= 3 && v <= 60 ? v : undefined);
export const readWater = (v) => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : undefined);
