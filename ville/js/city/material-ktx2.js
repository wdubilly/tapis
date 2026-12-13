// Les textures KTX2 (Basis) des matériaux locaux : le transcodeur WebAssembly de three.js est servi avec la page (dossier
// ville/basis/), jamais par un réseau pendant la marche. Le chargeur choisit au démarrage le format que le GPU lit (ASTC sur
// téléphone) : la texture reste compressée en mémoire graphique (APP-012). Les JPEG gardent le chemin `documentTexture`.
import { CompressedTexture, RGBA_ASTC_4x4_Format } from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { KTX2, documentTexture } from "./material-library.js";
// transcodeur de three.js copié dans ville/basis/ (même version que three.js), lu depuis la page de l'appli
export const TRANSCODER_PATH = "ville/basis/";
const bytesOf = (url) => Uint8Array.from(atob(url.slice(KTX2.length)), (c) => c.charCodeAt(0)).buffer;
/** Un « moteur » minimal pour `detectSupport` : les extensions de compression que le contexte GL du document sait lire (aucune sans contexte). */
export const probeRenderer = (gl) => {
    const get = (name) => gl?.getExtension?.(name);
    return { extensions: { has: (name) => get(name) != null, get } };
};
/** Le chargeur réel : un contexte GL jetable (le vrai moteur n'existe pas encore à l'accueil) sonde les formats compressés. */
export function createKtx2Loader(doc, path = TRANSCODER_PATH) {
    const loader = new KTX2Loader().setTranscoderPath(path);
    const gl = doc.createElement("canvas").getContext("webgl2");
    loader.detectSupport(probeRenderer(gl));
    return loader;
}
/**
 * Une texture rendue tout de suite, remplie quand le transcodage finit (comme une image qui se charge). Un échec est dit, jamais
 * avalé (QUA-002) : la texture reste vide et le mur garde sa teinte.
 */
export function ktx2Texture(loader, url, fail = (m) => { console.error(m); }) {
    const texture = new CompressedTexture([], 1, 1, RGBA_ASTC_4x4_Format);
    loader.parse(bytesOf(url), (loaded) => {
        texture.mipmaps = loaded.mipmaps;
        texture.image = loaded.image;
        texture.format = loaded.format;
        texture.type = loaded.type;
        texture.colorSpace = loaded.colorSpace;
        texture.generateMipmaps = false;
        texture.minFilter = loaded.minFilter;
        texture.magFilter = loaded.magFilter;
        texture.needsUpdate = true;
    }, (error) => { fail(`texture KTX2 illisible : ${String(error)}`); });
    return texture;
}
/** Un seul chargeur KTX2 par page : changer de ville ou de réglage ne relance ni transcodeur ni contexte graphique. */
const LOADERS = new WeakMap();
/** Le chargeur de textures de la page : KTX2 transcodé (chargeur créé à la première texture), JPEG par une image du document. */
export function textureLoader(doc, make = createKtx2Loader) {
    const ktx2 = () => {
        if (!LOADERS.has(doc))
            LOADERS.set(doc, make(doc));
        return LOADERS.get(doc);
    };
    return (url) => (url.startsWith(KTX2) ? ktx2Texture(ktx2(), url) : documentTexture(doc, url));
}
