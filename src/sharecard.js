// Le bilan à partager (Historique › une séance › Partager) : une image de la séance, au format des stories (1080 × 1350) : le parcours,
// la date, la distance en grand, la durée, le D+, les calories et les pas, avec la forme de la boucle pour une ville en 3D (vignettes.json)
// ou la courbe de vitesse sinon. Partagée par la feuille de partage du téléphone, ou enregistrée en image si elle n'existe pas.
import shapes from '../ville/data/vignettes.json' with { type: 'json' };
import { download, hm, nf, n1 } from './format.js';
import { dfmt } from './history.js';
import { t } from './i18n.js';
import { dU, dst } from './units.js';

export const W = 1080, H = 1350;
export const CARD = {canvas: () => document.createElement('canvas')};   // remplacé dans les tests (pas de dessin hors navigateur)
const ACC = '#e0482a', INK = '#1d1a3a', MUTE = '#6d6890';
const font = (px, w = 700) => w + ' ' + px + 'px "Inter Tight", system-ui, sans-serif';
/** La forme du parcours, dans le cadre (x, y, côté) : la boucle de la ville, ou la vitesse au fil de la séance. */
function drawShape(g, r, x, y, s) {
  g.lineWidth = 14; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = ACC; g.beginPath();
  if (r.city && shapes[r.city]) {   // le tracé de la vignette, agrandi pour remplir le cadre
    const n = shapes[r.city].match(/-?[\d.]+/g).map(Number), xs = n.filter((_, k) => !(k % 2)), ys = n.filter((_, k) => k % 2);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)], k = s / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1);
    g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x0, -y0); g.lineWidth = 14 / k; g.stroke(new Path2D(shapes[r.city])); g.restore(); return;
  }
  const p = r.samples || [], T = Math.max(1, p.at(-1)?.[0] || 1), top = Math.max(1, ...p.map(q => q[1]));
  p.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](x + q[0] / T * s, y + s - q[1] / top * s * .8));
  g.stroke();
}
/** Dessine le bilan de la séance `r` sur le contexte `g`. */
export function drawCard(g, r) {
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#fff6ec'); grd.addColorStop(1, '#ffd9c2'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = font(48, 800); g.fillText('tread', 80, 120); g.fillStyle = ACC; g.fillText('trek', 80 + g.measureText('tread').width, 120);
  g.fillStyle = INK; g.font = font(64, 800); g.fillText(r.name, 80, 260, W - 160);
  g.fillStyle = MUTE; g.font = font(40, 500); g.fillText(dfmt(r.at), 80, 320);
  drawShape(g, r, 620, 380, 380);
  g.fillStyle = ACC; g.font = font(190, 800); g.fillText(n1(dst(r.km)), 80, 640); g.fillStyle = INK; g.font = font(64, 700); g.fillText(dU(), 80, 720);
  const stats = [[hm(r.dur), t('durée')], [nf(r.climb || 0) + ' m', t('de D+')], [nf(r.kcal || 0), 'kcal'], [nf(r.steps || 0), t('pas')]];
  stats.forEach(([v, l], k) => { const x = 80 + k % 2 * 480, y = 900 + Math.floor(k / 2) * 190;
    g.fillStyle = INK; g.font = font(84, 800); g.fillText(v, x, y); g.fillStyle = MUTE; g.font = font(38, 500); g.fillText(l, x, y + 54); });
  g.fillStyle = MUTE; g.font = font(34, 500); g.fillText(t('Marché sur mon tapis avec Treadtrek'), 80, H - 70);
}
/** Le bilan en image, partagé (feuille de partage) ou enregistré. */
export async function shareCard(r) {
  const c = CARD.canvas(); c.width = W; c.height = H; drawCard(c.getContext('2d'), r);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')), name = 'treadtrek-' + new Date(r.at).toLocaleDateString('sv-SE') + '.png';
  const file = new File([blob], name, {type: 'image/png'});
  if (navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file], title: 'Treadtrek', text: r.name}); } catch {} return; }   // annulé : rien
  download(name, blob, 'image/png');
}
