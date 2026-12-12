// Éditeur de parcours.
import { $ } from './dom.js';
import { esc } from './format.js';
import { caption, scene } from './scene.js';
import { ctx, set } from './store.js';

export function renderList() {
  $('plist').innerHTML = ctx.progs.map(p => '<div class="card pitem"><div class="scene sm"><svg data-p="' + esc(p.id) + '" aria-hidden="true"></svg><div class="cap"></div>' +
    (p.route ? '<span class="badge">Carte</span>' : '') + '</div>' +
    '<div class="row"><button class="pri grow" data-r="' + esc(p.id) + '">Choisir</button><button data-e="' + esc(p.id) + '">Modifier</button>' + (p.route ? '<button data-d="' + esc(p.id) + '">Supprimer</button>' : '<button data-c="' + esc(p.id) + '">Copier</button>') + '</div></div>').join('');
  drawList();
}
export function drawList() {
  for (const svg of $('plist').querySelectorAll('svg[data-p]')) { const p = ctx.progs.find(x => x.id === svg.dataset.p); if (!p) continue;
    scene(svg, p, null); caption(svg.nextElementSibling, p); }
}
export function openEdit(p) {
  ctx.edit = JSON.parse(JSON.stringify(p));
  $('plistWrap').hidden = true; $('peditWrap').hidden = false; $('pname').value = ctx.edit.name; $('ptheme').value = ctx.edit.theme;
  $('pdel').hidden = !ctx.progs.some(x => x.id === ctx.edit.id);
  renderSteps(); scrollTo(0, 0);
}
export function renderSteps() {
  $('psteps').innerHTML = ctx.edit.steps.map((s, k) => '<div class="card step" data-k="' + k + '"><span class="n">' + (k + 1) + '</span>' +
    '<div><label>Durée (min)</label><input type="number" step="0.5" min="0.5" inputmode="decimal" data-f="d" value="' + (s.d / 60) + '"></div>' +
    '<div><label>Vitesse (km/h)</label><input type="number" step="0.1" min="' + set.smin + '" max="' + set.smax + '" inputmode="decimal" data-f="s" value="' + s.s + '"></div>' +
    '<div><label>Pente (%)</label><input type="number" step="1" min="0" max="' + set.imax + '" inputmode="numeric" data-f="i" value="' + s.i + '"></div>' +
    '<div class="act"><button data-a="up" aria-label="Monter">↑</button><button data-a="dn" aria-label="Descendre">↓</button><button data-a="dup" aria-label="Dupliquer">×2</button><button data-a="rm" aria-label="Supprimer">✕</button></div>' +
    '<div class="say"><label>Commentaire du coach (facultatif)</label><input data-f="say" maxlength="200" placeholder="Ex. : la montée commence, garde le rythme" value="' + esc(s.say || '') + '"></div></div>').join('');
  editSummary();
}
export function editSummary() { if (!ctx.edit) return; ctx.edit.name = $('pname').value || 'Sans nom'; scene($('pscn'), ctx.edit, null); caption($('pcap'), ctx.edit); }
