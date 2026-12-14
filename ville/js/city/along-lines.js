// Haies et clôtures (APP-003) : un modèle de l'habillage répété le long d'une ligne relevée, section après section, dans l'axe
// de chaque tronçon. Les sections d'un tronçon sont étirées de peu pour le remplir exactement : ni trou ni chevauchement.
import { closest } from "./near-route.js";
import { skin } from "./skin.js";
/** Plafond des sections posées pour toute la ville, les lignes les plus proches du parcours d'abord (une section : ~100 triangles). */
export const MAX_LINE_PIECES = 200;   // 500 rendait la marche saccadée sur téléphone (jusqu'à 100 000 triangles)
/**
 * Les pièces du modèle `kind` le long de `lines` ({ points }), une tous les `step` mètres environ ; `depth` aplatit le modèle
 * en travers de la ligne (une haie moins épaisse que la jardinière dont viennent ses buissons).
 */
export function partsAlong(lines, kind, step, route, depth = 1, max = MAX_LINE_PIECES) {
    const parts = [];
    let pieces = 0;
    for (const line of closest(lines.filter((l) => l.points.length >= 2), route, lines.length, (l) => l.points[0])) {
        for (const [i, b] of line.points.slice(1).entries()) {
            const a = line.points[i];
            const length = Math.hypot(b.x - a.x, b.z - a.z);
            const count = Math.max(1, Math.round(length / step));
            if (length === 0 || pieces + count > max)
                continue;
            const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length];
            // Le modèle s'allonge sur son axe X : ce cap l'aligne sur le tronçon.
            const yaw = Math.atan2(-uz, ux);
            for (let k = 0; k < count; k += 1) {
                const along = ((k + 0.5) * length) / count;
                for (const part of skin().furniture(kind))
                    parts.push(part.scale(length / count / step, 1, depth).rotateY(yaw).translate(a.x + ux * along, 0, a.z + uz * along));
            }
            pieces += count;
        }
    }
    return parts;
}
