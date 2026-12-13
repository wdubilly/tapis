// Les palettes de détails des façades (APP-008), un jeu par région lu de la recette en données (`app/assets/recette-regions.json`) :
// les familles décrivent des types de bâtiment valables partout, la palette porte la couleur locale. Une région sans jeu
// propre (Provence, région inconnue) garde le jeu de base.
import { PALETTES_PER_FAMILY } from "./facade-family.js";
import { FACADE_SETS } from "./recipe-data.js";
import { RECIPE, recipeFor } from "./region-palette.js";
export { PALETTES_PER_FAMILY };
/** Le jeu de base : celui de la Provence et le repli d'une région inconnue (les teintes d'avant les régions). */
export const PALETTES = FACADE_SETS["base"];
/** Le jeu de palettes d'un lieu : celui de son quartier s'il en porte un, sinon de sa région ; repli sur le jeu de base. */
export const palettesOf = (region, district) => FACADE_SETS[recipeFor(RECIPE, region, district).facadeSet.value];
