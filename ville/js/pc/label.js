// L'inscription du sac à dos : un petit texte blanc cerclé de sombre, dessiné une fois sur un canevas, lisible de derrière.
import { CanvasTexture, SRGBColorSpace } from "three";
export const LABEL_TEXT = "drwil";
export const LABEL_SIZE = { w: 256, h: 96 };
/** Le canevas du texte `text` (fond transparent) : `doc` donne le canevas, comme document.createElement. */
export function labelCanvas(doc, text = LABEL_TEXT) {
    const c = doc.createElement("canvas");
    c.width = LABEL_SIZE.w;
    c.height = LABEL_SIZE.h;
    const g = c.getContext("2d");
    g.font = "bold 72px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 10;
    g.lineJoin = "round";
    g.strokeStyle = "#2a1608";
    g.strokeText(text, LABEL_SIZE.w / 2, LABEL_SIZE.h / 2);
    g.fillStyle = "#ffffff";
    g.fillText(text, LABEL_SIZE.w / 2, LABEL_SIZE.h / 2);
    return c;
}
/** La texture de l'inscription, prête pour un matériau. */
export function labelTexture(doc, text = LABEL_TEXT) {
    const texture = new CanvasTexture(labelCanvas(doc, text));
    texture.colorSpace = SRGBColorSpace;
    return texture;
}
