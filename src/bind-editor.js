// Actions de l'onglet Parcours : éditeur, générateur, GPX, plan.
import { BASIC, PARCOURS, mkStep } from './courses.js';
import { ask } from './dialog.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { drawList, editSummary, openEdit, renderList, renderSteps } from './editor.js';
import { hm, n1, nf } from './format.js';
import { genProg } from './generator.js';
import { Pv } from './mapview.js';
import { gpxProg, loadGpx } from './gpx.js';
import { weekStart } from './history.js';
import { showView } from './nav.js';
import { planNext, preparePlan, renderPlan, renderToday } from './plan.js';
import { PLANS } from './plans.js';
import { clampI, clampS } from './program.js';
import { run } from './runstate.js';
import { ctx, savePlan, saveProgs } from './store.js';
import { THEMES } from './themes.js';

export const gpxEst = () => { if (!ctx.gpxCur) return; const sp = Math.min(8, Math.max(2, +$('xspd').value || 4.5));
  $('gpxinfo').textContent = n1(ctx.gpxCur.dist / 1000) + ' km · D+ ' + nf(ctx.gpxCur.dp) + ' m · environ ' + hm(ctx.gpxCur.dist / (sp / 3.6) * 1.08) + ' à ' + n1(sp) + ' km/h sur le tapis.'; };
// un GPX sans altitudes attend le relief en ligne : la fiche s'ouvre tout de suite, bouton Créer grisé pendant la recherche
async function importGpx(read, fname) {
  ctx.gpxCur = null; Pv.hide(); $('xgo').disabled = true; $('gpxinfo').textContent = 'Lecture du tracé et du relief…'; $('pgpx').hidden = false; $('pgen').hidden = true;
  try { ctx.gpxCur = await loadGpx(await read()); } catch (err) { $('pgpx').hidden = true; ask('Import impossible : ' + err.message + '.', 'OK', null); return; } finally { $('xgo').disabled = false; }
  $('xname').value = (ctx.gpxCur.name || fname.replace(/\.[^.]+$/, '')).slice(0, 60); gpxEst(); Pv.show(ctx.gpxCur.track); $('pgpx').scrollIntoView({block:'nearest'});
}
export function bindEditor() {
  $('ptheme').innerHTML = Object.entries(THEMES).map(([k, t]) => '<option value="' + k + '">' + t.n + '</option>').join('');
  $('plist').onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e) openEdit(ctx.progs.find(p => p.id === b.dataset.e));
    if (b.dataset.c) { const p = ctx.progs.find(p => p.id === b.dataset.c); openEdit({...JSON.parse(JSON.stringify(p)), id:'p' + Date.now(), name:p.name + ' (copie)'}); }
    if (b.dataset.r && !run.on) { $('psel').value = b.dataset.r; $('psel').onchange(); showView('run'); } };
  $('pnew').onclick = () => openEdit({id:'p' + Date.now(), theme:'foret', name:'Mon parcours', steps:[mkStep([5,3.5,0,'Échauffement, on démarre en douceur.']), mkStep([20,4.5,3]), mkStep([5,3.5,0,'Retour au calme.'])]});
  $('psteps').oninput = e => { const f = e.target.dataset.f; if (!f) return; const k = +e.target.closest('.step').dataset.k, v = e.target.value;
    if (f === 'd') ctx.edit.steps[k].d = Math.max(30, Math.round(+v * 60) || 30);
    if (f === 's') ctx.edit.steps[k].s = Math.round(clampS(+v) * 10) / 10;
    if (f === 'i') ctx.edit.steps[k].i = Math.round(clampI(+v));
    if (f === 'say') ctx.edit.steps[k].say = v;
    editSummary(); };
  $('psteps').onchange = e => { const f = e.target.dataset.f; if (f && f !== 'say') renderSteps(); };
  $('psteps').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = +b.closest('.step').dataset.k, st = ctx.edit.steps;
    if (b.dataset.a === 'up' && k > 0) [st[k - 1], st[k]] = [st[k], st[k - 1]];
    if (b.dataset.a === 'dn' && k < st.length - 1) [st[k + 1], st[k]] = [st[k], st[k + 1]];
    if (b.dataset.a === 'dup') st.splice(k + 1, 0, {...st[k], say:''});
    if (b.dataset.a === 'rm' && st.length > 1) st.splice(k, 1);
    renderSteps(); };
  $('padd').onclick = () => { ctx.edit.steps.push({...(ctx.edit.steps.at(-1) || mkStep([5,4,0])), say:''}); renderSteps(); };
  $('pname').oninput = editSummary;
  $('ptheme').onchange = e => { ctx.edit.theme = e.target.value; editSummary(); };
  $('psave').onclick = () => { ctx.edit.name = $('pname').value.trim() || 'Sans nom'; const k = ctx.progs.findIndex(p => p.id === ctx.edit.id);
    if (k >= 0) ctx.progs[k] = ctx.edit; else ctx.progs.push(ctx.edit); saveProgs(); fillSelect(); $('plistWrap').hidden = false; $('peditWrap').hidden = true; renderList(); };
  $('pcancel').onclick = () => { $('plistWrap').hidden = false; $('peditWrap').hidden = true; drawList(); };
  $('pdel').onclick = async () => { if (!await ask('Supprimer « ' + ctx.edit.name + ' » ?', 'Supprimer')) return;
    ctx.progs = ctx.progs.filter(p => p.id !== ctx.edit.id); if (!ctx.progs.length) ctx.progs = [...PARCOURS(), ...BASIC()]; saveProgs(); fillSelect(); $('pcancel').onclick(); renderList(); };

  // générateur, GPX, plan
  $('pgenb').onclick = () => { $('pgen').hidden = false; $('pgpx').hidden = true; Pv.hide(); $('pgen').scrollIntoView({block:'nearest'}); };
  $('gno').onclick = () => $('pgen').hidden = true;
  $('tgpx').onclick = () => $('gpxf').click();   // tuile « Randonnée sur carte » : choix du fichier GPX
  $('tplan').onclick = () => { $('plan').hidden = false; $('plan').scrollIntoView({block:'nearest'}); };
  $('ggo').onclick = () => { const m = Math.min(180, Math.max(10, Math.round(+$('gmin').value || 40))); $('pgen').hidden = true;
    openEdit(genProg(m, +$('glvl').value, $('gtype').value)); };
  $('gpxf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) return importGpx(() => f.text(), f.name); };
  // parcours d'exemple livrés avec l'appli (dossier gpx/), ouverts comme un fichier importé
  $('samples').onclick = e => { const b = e.target.closest('button[data-gx]'); if (!b) return;
    return importGpx(async () => { const r = await fetch('gpx/' + encodeURIComponent(b.dataset.gx)); if (!r.ok) throw new Error('parcours d\'exemple introuvable'); return r.text(); }, b.dataset.gx); };
  $('xspd').oninput = gpxEst;
  $('xno').onclick = () => { $('pgpx').hidden = true; Pv.hide(); };
  $('xgo').onclick = () => { if (!ctx.gpxCur) return;
    try { const p = gpxProg(ctx.gpxCur, Math.min(8, Math.max(2, +$('xspd').value || 4.5)), Math.max(0, +$('xmax').value || 0), $('xname').value.trim()); $('pgpx').hidden = true; Pv.hide(); openEdit(p); }
    catch (err) { ask('Import impossible : ' + err.message + '.', 'OK', null); } };
  $('plan').onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.plgo) { const id = $('plsel').value; ctx.plan = {id, start:weekStart(Date.now()), load0:PLANS[id].lest ? Math.max(1, +$('plload').value || 5) : 0, done:[]}; savePlan(); renderPlan(); renderToday(); }
    if (b.dataset.prep) preparePlan();
    if (b.dataset.plstop && (planNext()?.end || await ask('Arrêter le plan en cours ? Les séances déjà faites restent dans l\'historique.', 'Arrêter'))) { ctx.plan = null; savePlan(); renderPlan(); renderToday(); } };
  $('today').onclick = e => { if (e.target.closest('button[data-prep]')) preparePlan(); };
}
