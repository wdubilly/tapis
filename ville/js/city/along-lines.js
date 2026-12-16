// Haies et clôtures (APP-003) : un modèle de l'habillage répété le long d'une ligne relevée, section après section, dans l'axe
// de chaque tronçon. Les sections d'un tronçon sont étirées de peu pour le remplir exactement : ni trou ni chevauchement.
import { closest, nearestOnRoute } from "./near-route.js";
import { skin } from "./skin.js";
/** Plafond des sections posées pour toute la ville, les lignes les plus proches du parcours d'abord (une section : ~100 triangles). */
export const MAX_LINE_PIECES = 200;
/** Une section dont un bout ou le centre est à moins de GATE_CLEAR_M du parcours n'est pas posée : le chemin passe par une ouverture, sans traverser de barrière (le personnage vu de derrière a de l'épaisseur). */
export const GATE_CLEAR_M = 1.1;   // 500 rendait la marche saccadée sur téléphone (jusqu'à 100 000 triangles)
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
            let open = 0;
            for (let k = 0; k < count; k += 1) {
                const along = ((k + 0.5) * length) / count;
                const half = length / count / 2;
                if ([-half, 0, half].some((s) => nearestOnRoute({ x: a.x + ux * (along + s), z: a.z + uz * (along + s) }, route).d < GATE_CLEAR_M)) {
                    open += 1;
                    continue;
                }
                for (const part of skin().furniture(kind))
                    parts.push(part.scale(length / count / step, 1, depth).rotateY(yaw).translate(a.x + ux * along, 0, a.z + uz * along));
            }
            pieces += count - open;
        }
    }
    return parts;
}
