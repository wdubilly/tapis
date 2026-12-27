// Mesure anonyme de l'usage (Umami, sans cookie, voir legal.html) : combien de séances lancées, de quel type, menées jusqu'où,
// et sur quel genre de tapis. Rien qui désigne quelqu'un : ni nom, ni profil, ni parcours personnel, ni nom du tapis.
// Sans Umami (bloqué, hors ligne, en développement), rien ne se passe.
/** Envoie un événement nommé ; une erreur du script de mesure ne gêne jamais la séance. */
export function track(name, data) {
  try { globalThis.umami?.track(name, data); } catch {}
}
/** Le type d'une séance : ville en 3D, plan d'entraînement, parcours GPX, ou programme. */
export const kindOf = p => p.city ? 'ville 3D' : p.planKey ? 'plan' : p.route ? 'parcours GPX' : 'programme';
/** Le tapis, sans son nom : vrai tapis, tapis réglé à la main, ou simulateur. */
export const tapOf = dev => !dev ? 'aucun' : dev.manual ? 'sans Bluetooth' : dev.name === 'Simulateur' ? 'simulateur' : 'vrai tapis';
/** La durée marchée, arrondie à une tranche (secondes). */
export const bandOf = s => s < 600 ? 'moins de 10 min' : s < 1800 ? '10 à 30 min' : s < 3600 ? '30 à 60 min' : 'plus d\'une heure';
