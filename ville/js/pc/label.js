// L'inscription du sac à dos et l'étiquette au-dessus de la tête : le nom en blanc sur une plaque sombre, dessiné une fois sur un canevas.
// Le fond sombre le garde lisible en plein jour comme de nuit.
import { CanvasTexture, SRGBColorSpace } from "three";
export const LABEL_TEXT = "drwil";
export const LABEL_SIZE = { w: 256, h: 96 };
const PLATE = "#1b1b1be6", INK = "#ffffff";
/** Le canevas du texte `text` sur sa plaque (coins arrondis, hors plaque transparent) : `doc` donne le canevas, comme document.createElement. */
export function labelCanvas(doc, text = LABEL_TEXT) {
    const { w, h } = LABEL_SIZE;
    const c = doc.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = PLATE;
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, 22);
    g.fill();
    g.font = "bold 66px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = INK;
    g.fillText(text, w / 2, h / 2 + 3);
    return c;
}
/** La texture de l'inscription, prête pour un matériau. */
export function labelTexture(doc, text = LABEL_TEXT) {
    const texture = new CanvasTexture(labelCanvas(doc, text));
    texture.colorSpace = SRGBColorSpace;
    return texture;
}
