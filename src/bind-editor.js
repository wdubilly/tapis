// Actions de l'onglet Parcours : éditeur, générateur, GPX, plan.
import { focusMode, openMode } from './modes.js';
import { BASIC, PARCOURS, mkStep } from './courses.js';
import { bindGpx } from './bind-gpx.js';
import { ask } from './dialog.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { chips } from './chips.js';
import { ED, LIB, closeEdit, drawList, editSummary, openEdit, renderList, renderSteps, showLib } from './editor.js';
import { leaveSub, toUrl } from './router.js';
import { genProg } from './generator.js';
import { t } from './i18n.js';
import { Pv } from './mapview.js';
import { weekStart } from './history.js';
import { showView } from './nav.js';
import { PICK, planNext, preparePlan, renderPlan, renderToday, shiftPlan } from './plan.js';
import { PLANS } from './plans.js';
import { forgetPlace } from './resume.js';
import { clampI, clampS } from './program.js';
import { run } from './runstate.js';
import { ctx, savePlan, saveProgs, set } from './store.js';
import { THEMES } from './themes.js';
import { toKmh } from './units.js';
import { usePass, villeProg, aboutOpen, moreVilles } from './villes.js';
import { calClick, calDay } from './plancal.js';
import { stepsProg } from './steps.js';

// supprime un parcours (avec son endroit de reprise) ; liste vide : les parcours fournis reviennent
async function delProg(p) {
  if (!await ask(t('Supprimer « {nom} » ?', {nom: p.name}), t('Supprimer'))) return false;
  ctx.progs = ctx.progs.filter(x => x.id !== p.id); if (!ctx.progs.length) ctx.progs = [...PARCOURS(), ...BASIC()];
  forgetPlace(p.id); saveProgs(); fillSelect(); renderList(); return true;
}
export function bindEditor() {
  bindGpx();
  chips('gsteps', [['', t('Non, la durée')], ['3400', t('3 400 pas (3 fois par jour)')], ['5000', t('5 000 pas (2 fois par jour)')], ['10000', t('10 000 pas d\'un coup')]], '');
  chips('glvl', [['0', t('Facile')], ['1', t('Moyenne')], ['2', t('Soutenue')]], '1');
  chips('gtype', [['plat', t('Plat, allure variée')], ['cotes', t('Côtes')], ['inter', t('Intervalles')], ['prog', t('Montée progressive')]], 'plat');
  $('plist').onclick = e => { const b = e.target.closest('button,[data-r]'); if (!b) return;   // la carte illustrée entière choisit sa séance
    if (b.dataset.e) openEdit(ctx.progs.find(p => p.id === b.dataset.e));
    if (b.dataset.d) delProg(ctx.progs.find(p => p.id === b.dataset.d));   // parcours importé d'un GPX
    if (b.dataset.r && !run.on) { $('psel').value = b.dataset.r; $('psel').onchange(); showView('run'); } };
  $('pnew').onclick = () => openEdit({id:'p' + Date.now(), theme:'foret', name:t('Mon parcours'), steps:[mkStep([5,3.5,0,t('Échauffement, on démarre en douceur.')]), mkStep([20,4.5,3]), mkStep([5,3.5,0,t('Retour au calme.')])]});
  $('psteps').oninput = e => { const f = e.target.dataset.f; if (!f) return; const k = +e.target.closest('.step').dataset.k, v = e.target.value;
    if (f === 'd') ctx.edit.steps[k].d = Math.max(30, Math.round(+v * 60) || 30);
    if (f === 's') ctx.edit.steps[k].s = Math.round(clampS(toKmh(+v)) * 10) / 10;
    if (f === 'i') ctx.edit.steps[k].i = Math.round(clampI(+v));
    if (f === 'say') ctx.edit.steps[k].say = v;
    editSummary(); };
  $('psteps').onchange = e => { const f = e.target.dataset.f; if (f && f !== 'say') renderSteps(); };
  $('psteps').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = +b.closest('.step').dataset.k, st = ctx.edit.steps;
    if (b.dataset.a === 'open') ED.open = ED.open === k ? -1 : k;
    if (b.dataset.a === 'up' && k > 0) { [st[k - 1], st[k]] = [st[k], st[k - 1]]; ED.open = k - 1; }
    if (b.dataset.a === 'dn' && k < st.length - 1) { [st[k + 1], st[k]] = [st[k], st[k + 1]]; ED.open = k + 1; }
    if (b.dataset.a === 'dup') { st.splice(k + 1, 0, {...st[k], say:''}); ED.open = k + 1; }
    if (b.dataset.a === 'rm' && st.length > 1) { st.splice(k, 1); ED.open = -1; }
    renderSteps(); };
  $('padd').onclick = () => { ctx.edit.steps.push({...(ctx.edit.steps.at(-1) || mkStep([5,4,0])), say:''}); ED.open = ctx.edit.steps.length - 1; renderSteps(); };
  $('pname').oninput = editSummary;
  $('ptheme').onchange = e => { ctx.edit.theme = e.target.value; editSummary(); };
  $('psave').onclick = () => { ctx.edit.name = $('pname').value.trim() || t('Sans nom'); const k = ctx.progs.findIndex(p => p.id === ctx.edit.id);
    for (const s of ctx.edit.steps) delete s.s0;   // vitesses écrites à la main : celles-là, à n'importe quelle allure (gait.js)
    if (k >= 0) ctx.progs[k] = ctx.edit; else ctx.progs.push(ctx.edit); saveProgs(); fillSelect(); closeEdit(); renderList(); };
  // « Enregistrer comme copie » : les changements partent dans un nouveau parcours, l'original reste tel quel
  $('pcopy').onclick = () => { const nm = $('pname').value.trim() || t('Sans nom'), orig = ctx.progs.find(p => p.id === ctx.edit.id)?.name;
    $('pname').value = (nm === orig ? nm + ' ' + t('(copie)') : nm).slice(0, 60); ctx.edit.id = 'p' + Date.now(); delete ctx.edit.src; $('psave').onclick(); };
  $('pcancel').onclick = () => { closeEdit(); drawList(); };
  $('pdel').onclick = async () => { if (await delProg(ctx.edit)) $('pcancel').onclick(); };

  // générateur, GPX, plan
  $('pgenb').onclick = () => { showLib(false); focusMode(true); $('pgen').hidden = false; $('pgpx').hidden = $('pmapc').hidden = true; Pv.hide(); $('pgen').scrollIntoView({block:'nearest'}); };
  $('gno').onclick = () => $('pgen').hidden = true;
  // tuiles « Ville en 3D » et « Parcours illustrés » : leurs parcours prêts à l'emploi ; une ville choisie crée son parcours (une fois)
  $('pvil').onclick = () => openMode('ville');
  $('pill').onclick = () => openMode('illus');
  $('pvils').addEventListener('toggle', e => aboutOpen(e.target), true);   // « Le parcours » : texte écrit au dépliage
  $('pvils').onclick = e => { if (e.target.closest('#vmore')) { moreVilles(); return; } const ps = e.target.closest('button[data-pass]'); if (ps) { usePass(ps.dataset.pass); return; }   // le passe d'une ville fermée
    const b = e.target.closest('button[data-city]'); if (!b || run.on) return; const p = villeProg(b.dataset.city, set.cityGoal);   // la durée choisie en tête de liste (sinon celle de la ville)
    renderList(); showLib(false); leaveSub('prog', () => { $('psel').value = p.id; $('psel').onchange(); showView('run'); }); };
  $('plibback').onclick = () => { showLib(false); leaveSub('prog'); };
  $('tplan').onclick = () => { focusMode(true); $('plan').hidden = false; $('plan').scrollIntoView({block:'nearest'}); };
  $('ggo').onclick = () => { const m = Math.min(180, Math.max(10, Math.round(+$('gmin').value || 40))), n = +$('gsteps').value; $('pgen').hidden = true;
    openEdit(n ? stepsProg(n, +$('glvl').value, $('gtype').value) : genProg(m, +$('glvl').value, $('gtype').value)); };   // un nombre de pas choisi : la durée en découle
  $('plan').onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.plpick) { PICK.id = b.dataset.plpick; renderPlan(); }
    if (b.dataset.cd) { calDay(ctx.plan, planNext().ss.length, +b.dataset.cd); renderPlan(); }
    if (b.dataset.plgo) { const id = PICK.id; ctx.plan = {id, start:weekStart(Date.now()), load0:PLANS[id].lest ? Math.max(1, +$('plload').value || 5) : 0, done:[]}; savePlan(); renderPlan(); renderToday(); }
    if (b.dataset.prep) preparePlan();
    if (b.dataset.plshift) shiftPlan();
    if (b.dataset.calg || b.dataset.calics) calClick(b, ctx.plan, PLANS[ctx.plan.id]);
    if (b.dataset.plstop && (planNext()?.end || await ask(t('Arrêter le plan en cours ? Les séances déjà faites restent dans l\'historique.'), t('Arrêter')))) { ctx.plan = null; savePlan(); renderPlan(); renderToday(); } };
  $('pplan').onclick = preparePlan;   // accueil : la séance du jour du plan
  $('today').onclick = e => { if (e.target.closest('button[data-prep]')) preparePlan(); };
}
