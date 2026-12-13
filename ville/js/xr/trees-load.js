export const treeFallbackNotice = (reason) => `Arbres stylisés indisponibles (${reason}) : arbres simples à la place.`;
/** Lance le chargement ; la promesse ne rejette jamais. Sans chargeur, les arbres restent procéduraux sans rien dire. */
export function preloadTrees(load) {
    if (!load)
        return Promise.resolve({ notice: "" });
    return load().then((pack) => ({ pack, notice: "" }), (error) => ({ notice: treeFallbackNotice(error instanceof Error ? error.message : String(error)) }));
}
/** Un afficheur de message qui garde celui des arbres devant le message qu'on lui donne (le rendu Google peut aussi échouer). */
export const withTreeNotice = (loaded, show) => (text) => {
    show([loaded.notice, text].filter((part) => part !== "").join(" "));
};
