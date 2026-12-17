// La circulation selon la voie : une nationale du centre est passante, une petite route de colline presque vide. La densité de la
// région (figurants) est multipliée par la part de sa classe, puis, hors des quartiers bâtis, réduite encore : en randonnée, on
// croise une voiture ou trois, pas une file.
/** La part de circulation de chaque classe de voie (une bretelle compte comme sa voie). */
export const CLASS_TRAFFIC = { trunk: 1, primary: 1, secondary: 0.8, tertiary: 0.5, residential: 0.25, living_street: 0.1, unclassified: 0.1, service: 0.05 };
/** Hors du bâti, la circulation tombe à 10 % (une case de 40 m sans bâtiment n'est pas en ville). */
export const RURAL_TRAFFIC = 0.1;
export const classTraffic = (highway) => CLASS_TRAFFIC[highway.replace(/_link$/, "")] ?? CLASS_TRAFFIC.service;
/** La part de la voie bordée de bâtiments : `near(p)` rend les emprises proches d'un point (grille de traffic-lanes.js). */
export function builtShare(points, near) {
    return points.filter((p) => near(p).length > 0).length / points.length;
}
/** Le multiplicateur de circulation d'une voie : sa classe, et la part bâtie de son tracé (`near` absent : une ville sans aucun
 *  bâtiment ne dit pas où est le bâti, rien n'est réduit pour cela). */
export const quietFactor = (highway, points, near) => classTraffic(highway) * (near === undefined ? 1 : RURAL_TRAFFIC + (1 - RURAL_TRAFFIC) * builtShare(points, near));
