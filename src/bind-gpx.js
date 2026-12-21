// Import GPX (fichier ou parcours d'exemple) : le parcours est gardé dans « Mes parcours » dès qu'il est lu ;
// la fiche d'import (nom, vitesse, durée max) met ensuite à jour ce même parcours.
import { focusMode, openMode } from './modes.js';
import { ask } from './dialog.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { openEdit, renderList, showLib } from './editor.js';
import { hm, n1, nf } from './format.js';
import { gpxProg, loadGpx } from './gpx.js';
import { t } from './i18n.js';
import { Pv } from './mapview.js';
import { showView } from './nav.js';
import { leaveSub } from './router.js';
import { run } from './runstate.js';
import { ctx, saveProgs } from './store.js';
import { dU, dst, sU, spd, toKmh } from './units.js';

const speed = () => Math.min(8, Math.max(2, toKmh(+$('xspd').value) || 4.5));   // km/h
const oops = err => ask(t('Import impossible : {e}.', {e: err.message}), 'OK', null);
export const gpxEst = () => { if (!ctx.gpxCur) return; const sp = speed();
  $('gpxinfo').textContent = t('{d} · D+ {m} m · environ {h} à {v} sur le tapis.', {d: n1(dst(ctx.gpxCur.dist / 1000)) + ' ' + dU(), m: nf(ctx.gpxCur.dp), h: hm(ctx.gpxCur.dist / (sp / 3.6) * 1.08), v: n1(spd(sp)) + ' ' + sU()}); };
// crée ou met à jour le parcours gardé (même id : pas de doublon), en tête de « Mes parcours »
export function gpxKeep() {
  const g = ctx.gpxCur, p = {...gpxProg(g, speed(), Math.max(0, +$('xmax').value || 0), $('xname').value.trim()), id:g.id, src:g.src}, k = ctx.progs.findIndex(x => x.id === p.id);
  if (k >= 0) ctx.progs[k] = p; else ctx.progs.unshift(p);
  saveProgs(); fillSelect(); renderList(); return p;
}
// un GPX sans altitudes attend le relief (tuiles de terrain) : la fiche s'ouvre tout de suite, boutons grisés pendant la recherche
async function importGpx(read, src) {
  showLib(false); focusMode(true); ctx.gpxCur = null; Pv.hide(); $('xgo').disabled = $('xrun').disabled = true; $('gpxinfo').textContent = t('Lecture du tracé et du relief…'); $('pgpx').hidden = false; $('pgen').hidden = $('pmapc').hidden = true;
  try { const g = await loadGpx(await read());
    // un fichier déjà importé (même nom de fichier) met à jour son parcours au lieu d'en ajouter un second
    ctx.gpxCur = Object.assign(g, {src, id:ctx.progs.find(x => x.route && x.src === src)?.id || 'p' + Date.now()});
    $('xname').value = (g.name || src.replace(/\.[^.]+$/, '')).slice(0, 60); gpxKeep(); }
  catch (err) { ctx.gpxCur = null; $('pgpx').hidden = true; oops(err); return; }
  finally { $('xgo').disabled = $('xrun').disabled = false; }
  gpxEst(); Pv.show(ctx.gpxCur.track); $('pgpx').scrollIntoView({block:'nearest'});
}
const close = () => { $('pgpx').hidden = true; Pv.hide(); };
export function bindGpx() {
  // tuile « Randonnée sur carte » : ouvre la carte d'import (bouton GPX, exemples, où trouver des tracés)
  $('pmap').onclick = () => openMode('rando');
  $('pmapno').onclick = () => { $('pmapc').hidden = true; };
  $('tgpx').onclick = () => $('gpxf').click();
  $('gpxf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) return importGpx(() => f.text(), f.name); };
  // parcours d'exemple livrés avec l'appli (dossier gpx/), ouverts comme un fichier importé
  // sous « Mes parcours » : on revient à l'accueil de l'écran, où s'ouvre la fiche de la randonnée
  // « Choisir » (data-go) : une fois gardée, la randonnée est choisie pour la séance, comme « Marcher ce parcours »
  $('plibs').onclick = e => { const b = e.target.closest('[data-gx]'); if (!b) return;   // la carte entière, ou ses boutons
    showLib(false); leaveSub('prog', async () => { await $('samples').onclick({target: {closest: () => b}}); if (b.dataset.go) $('xrun').onclick(); }); };
  $('samples').onclick = e => { const b = e.target.closest('button[data-gx]'); if (!b) return;
    return importGpx(async () => { const r = await fetch('gpx/' + encodeURIComponent(b.dataset.gx)); if (!r.ok) throw new Error(t('parcours d\'exemple introuvable')); return r.text(); }, b.dataset.gx); };
  $('xspd').oninput = gpxEst;
  // réglage modifié : le parcours gardé est recalculé
  $('xspd').onchange = $('xmax').onchange = $('xname').onchange = () => { if (!ctx.gpxCur) return; try { gpxKeep(); } catch (err) { oops(err); } };
  // Fermer la fiche ramène aux randonnées (le mode d'où l'on vient), pas aux tuiles
  $('xno').onclick = () => { close(); openMode('rando'); };
  $('xgo').onclick = () => { if (!ctx.gpxCur) return; const p = ctx.progs.find(x => x.id === ctx.gpxCur.id); close(); openEdit(p); };
  $('xrun').onclick = () => { if (!ctx.gpxCur || run.on) return; $('psel').value = ctx.gpxCur.id; close(); $('psel').onchange(); showView('run'); };
}
