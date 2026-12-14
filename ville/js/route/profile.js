// La pente du parcours de ville à une distance marchée : le tapis la suit, le regard s'incline avec elle. Le profil compte un
// point tous les `stepM` mètres de la boucle ; le chemin suivi (sur le trottoir) n'a pas tout à fait sa longueur : on lit à la
// même proportion du tour, et la boucle recommence tant que la séance dure.
/** Pente (%) à `d` mètres du départ d'un parcours de `lengthM` mètres ; sans profil, plat. */
export function gradeAt(profile, lengthM, d) {
    const grades = profile?.grades ?? [];
    if (grades.length === 0 || !(lengthM > 0))
        return 0;
    const share = (((d % lengthM) + lengthM) % lengthM) / lengthM;
    return grades[Math.min(grades.length - 1, Math.floor(share * grades.length))];
}
/** Le regard se lève d'une fois et demie l'angle de la pente : en montée on regarde le haut de la rue. */
export const TILT_GAIN = 1.5;
export const tiltFor = (grade) => Math.atan(grade / 100) * TILT_GAIN;
