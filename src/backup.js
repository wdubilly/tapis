// Sauvegarde complète dans un fichier JSON, et restauration par fusion.
import { ask } from './dialog.js';
import { $ } from './dom.js';
import { download } from './format.js';
import { L, t } from './i18n.js';
import { PLANS } from './plans.js';
import { ctx, saveHist, saveMedia, savePlan, saveProgs, saveSet, set } from './store.js';

export const bkStat = () => $('bkstat').textContent = set.lastBackup ? t('Dernier export :') + ' ' + new Date(set.lastBackup).toLocaleDateString(L.loc) : t('Jamais exporté');
export function bindBackup() {
  $('bkexp').onclick = () => {
    const d = {app:'tapis', v:1, at:new Date().toISOString(), settings:set, programs:ctx.progs, history:ctx.hist, plan:ctx.plan, media:ctx.media.filter(m => m.type === 'yt')};
    download('tapis-sauvegarde-' + new Date().toLocaleDateString('sv-SE') + '.json', JSON.stringify(d), 'application/json');
    set.lastBackup = Date.now(); saveSet(); bkStat();
  };
  $('bkimpf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let d; try { d = JSON.parse(await f.text()); if (d.app !== 'tapis') throw 0; } catch { ask(t('Ce fichier n\'est pas une sauvegarde de l\'appli.'), 'OK', null); return; }
    const nh = (d.history || []).filter(r => r?.id && !ctx.hist.some(x => x.id === r.id)).length;
    if (!await ask(t('Restaurer cette sauvegarde ? {s} séance(s) et {p} parcours. Rien n\'est effacé : les séances et parcours du fichier s\'ajoutent aux tiens, et ses réglages remplacent les actuels.', {s: nh, p: (d.programs || []).length}), t('Restaurer'))) return;
    for (const r of d.history || []) if (r?.id && !ctx.hist.some(x => x.id === r.id)) ctx.hist.push(r);
    ctx.hist.sort((a, b) => b.at - a.at); saveHist();
    for (const p of d.programs || []) { if (!p?.id || !Array.isArray(p.steps)) continue; const k = ctx.progs.findIndex(x => x.id === p.id); if (k >= 0) ctx.progs[k] = p; else ctx.progs.push(p); } saveProgs();
    for (const m of d.media || []) if (m?.id && m.type === 'yt' && !ctx.media.some(x => x.id === m.id)) ctx.media.push(m); saveMedia();
    if (d.plan && !ctx.plan && PLANS[d.plan.id]) { ctx.plan = d.plan; savePlan(); }
    if (d.settings) { Object.assign(set, d.settings); saveSet(); }
    location.reload();
  };
}
