// Quel personnage marche devant toi : un homme (drwil), une femme (Ley), un chien, ou mon avatar. « Auto » suit le sexe du profil ; sans sexe renseigné, le chien.
export const KINDS = ["drwil", "ley", "chien"];
export const CHOICES = ["auto", ...KINDS];
/** Les noms écrits sur le sac (le chien n'en porte pas). */
export const NAMES = { drwil: "drwil", ley: "Ley" };
/** Le personnage à montrer pour le choix `choice` et le sexe du profil `sex` (« h », « f » ou rien). */
export function characterFor(choice, sex) {
    if (KINDS.includes(choice) || choice === "avatar")   // mon avatar, fait dans les réglages (src/avatar.js)
        return choice;
    return sex === "h" ? "drwil" : sex === "f" ? "ley" : "chien";
}
/** La caméra suit un chien de plus près qu'une personne. */
export const rigOf = (kind) => (kind === "chien" ? "chien" : "humain");
