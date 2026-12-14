// Résolution qui s'adapte au téléphone : si l'image n'atteint pas 30 images par seconde, la ville se dessine un peu moins
// finement (ratio de pixels abaissé par paliers), jusqu'à retrouver de la fluidité. Un téléphone puissant garde sa résolution.
/** Image trop lente : plus de 1/30 s en moyenne. */
export const SLOW_S = 1 / 30;
/** Moyenne sur ce nombre d'images, et palier de baisse du ratio, jusqu'au plancher. */
export const WINDOW = 45;
export const STEP = 0.25;
export const FLOOR = 0.6;
/** `frame(t)` à chaque image (t en secondes) : rend le nouveau ratio de pixels quand il faut l'abaisser, sinon null. */
export function createAdaptive(ratio) {
    let last = null, sum = 0, n = 0, current = ratio;
    return {
        frame: (t) => {
            const dt = last === null ? 0 : t - last;
            last = t;
            // une image très longue (onglet caché, chargement) ne compte pas : ce n'est pas la ville qui est lente
            if (dt <= 0 || dt > 0.5)
                return null;
            sum += dt;
            n += 1;
            if (n < WINDOW)
                return null;
            const slow = sum / n > SLOW_S;
            sum = 0;
            n = 0;
            if (!slow || current <= FLOOR)
                return null;
            current = Math.max(FLOOR, Math.round((current - STEP) * 100) / 100);
            return current;
        },
    };
}
